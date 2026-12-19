import { addDays, diffDays, type DayKey } from '../../../core/time'

/**
 * Menstrual cycle prediction v1 (PRD M09 + X07). Pure. Every number below comes from a source in PRD §17:
 * FIGO System 1 [R7] (24–38 days, bleeding ≤ 8 days, regularity by age), the 6-day fertile window [R8], the luteal phase
 * (12.4 days, classic 14 ± 2) [R9] and the mean cycle length used only when nothing is known [R22].
 * Predictions are estimates with a range — never contraception (fixed warning in the UI).
 */

export type Regularity = 'regular' | 'somewhat' | 'irregular' | 'unknown'

/** Onboarding answers (`modules.cycle.config`, DATABASE §3.1). */
export interface CycleConfig {
  lastPeriodStart?: DayKey
  avgPeriodLength?: number
  avgCycleLength?: number
  regularity?: Regularity
  hormonalContraception?: boolean
}

export interface PeriodLike {
  startDayKey: DayKey
  /** null = still going */
  endDayKey: DayKey | null
}

export const CYCLE_LIMITS = {
  /** PRD M09 step 1: shorter or longer "cycles" are treated as a missed log and left out */
  minCycle: 15,
  maxCycle: 60,
  /** FIGO normal frequency and duration [R7] — the gentle note */
  normalMin: 24,
  normalMax: 38,
  maxBleedDays: 8,
  /** Cycles used for the estimate, and how many make it "history" (PRD M09 steps 2–3) */
  window: 6,
  minHistory: 3,
} as const

/** Mean cycle length 28.9 days [R22], rounded; used only with no logged cycle and no onboarding answer. */
const DEFAULT_CYCLE_DAYS = 29
/** Uncertainty without history: ±3 when the user said "regular", else ±7 (PRD M09 step 4) */
const SPREAD_REGULAR = 3
const SPREAD_OTHER = 7
/** Ovulation 12–16 days before the next period, most likely 14 [R9] */
const OVULATION = { early: 16, likely: 14, late: 12 } as const
/** Fertile window: 5 days before the earliest ovulation to 1 day after the latest [R8] */
const FERTILE_BEFORE = 5
const FERTILE_AFTER = 1

export interface CompletedCycle {
  start: DayKey
  length: number
  /** Days of bleeding when the period's end is known */
  periodLength: number | null
  /** Outside 15–60 days: probably a missed or doubled log (shown, not used) */
  excluded: boolean
}

export interface DayRange {
  from: DayKey
  to: DayKey
}

export type CyclePhase = 'period' | 'follicular' | 'fertile' | 'luteal' | 'late'

export interface CyclePrediction {
  status: 'empty' | 'paused' | 'ok'
  cycles: CompletedCycle[]
  /** Where the length estimate comes from */
  source: 'history' | 'config' | 'default'
  cycleLength: number
  /** null when nothing tells how long bleeding lasts (no invented default) */
  periodLength: number | null
  /** ± days around the most likely start */
  spread: number
  currentStart: DayKey | null
  /** The current start was carried forward from the onboarding date (no period logged yet) */
  projected: boolean
  cycleDay: number | null
  nextPeriod: (DayRange & { likely: DayKey }) | null
  /** Hidden with hormonal contraception (PRD M09 step 8) */
  ovulation: (DayRange & { likely: DayKey }) | null
  fertile: DayRange | null
  phase: CyclePhase | null
  /** Shortest-to-longest spread of recent cycles above the FIGO limit for the age [R7] — not a diagnosis */
  irregular: boolean
  /** PRD M09 "nazik yönlendirme": 2 of the last 3 cycles outside 24–38 days, or bleeding over 8 days */
  gentleNote: boolean
  hormonal: boolean
}

/** FIGO regularity limit by age [R7]: 18–25 → 9, 26–41 → 7, 42–45 → 9 days; age unknown → 8 (PRD M09 step 5). */
export function regularityLimit(age?: number): number {
  if (age === undefined || !Number.isFinite(age)) return 8
  if (age < 26) return 9
  if (age <= 41) return 7
  return 9
}

/** Consecutive period starts make cycles; implausible ones are kept but marked (PRD M09 step 1). */
export function completedCycles(periods: readonly PeriodLike[]): CompletedCycle[] {
  const sorted = [...periods].sort((a, b) => a.startDayKey.localeCompare(b.startDayKey))
  const out: CompletedCycle[] = []
  for (let i = 0; i + 1 < sorted.length; i++) {
    const p = sorted[i]
    const next = sorted[i + 1]
    if (!p || !next) continue
    const length = diffDays(p.startDayKey, next.startDayKey)
    out.push({
      start: p.startDayKey,
      length,
      periodLength: p.endDayKey ? diffDays(p.startDayKey, p.endDayKey) + 1 : null,
      excluded: length < CYCLE_LIMITS.minCycle || length > CYCLE_LIMITS.maxCycle,
    })
  }
  return out
}

/** Weighted mean, newer values weigh more (1, 2, … n) — PRD M09 step 3. */
export function recencyWeightedMean(values: readonly number[]): number {
  let sum = 0
  let weights = 0
  values.forEach((v, i) => {
    sum += v * (i + 1)
    weights += i + 1
  })
  return weights ? sum / weights : NaN
}

/** Sample standard deviation (n − 1). */
export function sampleSd(values: readonly number[]): number {
  if (values.length < 2) return 0
  const mean = values.reduce((s, v) => s + v, 0) / values.length
  return Math.sqrt(values.reduce((s, v) => s + (v - mean) ** 2, 0) / (values.length - 1))
}

const mean = (values: readonly number[]) => values.reduce((s, v) => s + v, 0) / values.length

/** The period covering `day`, if any (an ongoing one covers every day from its start). */
export function periodOn(periods: readonly PeriodLike[], day: DayKey): PeriodLike | undefined {
  return periods.find((p) => p.startDayKey <= day && (p.endDayKey === null || p.endDayKey >= day))
}

export interface CycleInput {
  periods: readonly PeriodLike[]
  config: CycleConfig
  today: DayKey
  age?: number
  /** Profile → special status "pregnant": predictions pause (PRD M09 step 9) */
  pregnant?: boolean
}

/** Next period, ovulation, fertile window, today's phase and the notes (PRD M09 steps 1–10). */
export function predictCycle({ periods, config, today, age, pregnant = false }: CycleInput): CyclePrediction {
  const logged = [...periods].filter((p) => p.startDayKey <= today).sort((a, b) => a.startDayKey.localeCompare(b.startDayKey))
  const cycles = completedCycles(logged)
  const valid = cycles.filter((c) => !c.excluded).slice(-CYCLE_LIMITS.window)
  const lengths = valid.map((c) => c.length)
  const hormonal = config.hormonalContraception === true
  const base: CyclePrediction = {
    status: 'empty',
    cycles,
    source: 'default',
    cycleLength: DEFAULT_CYCLE_DAYS,
    periodLength: null,
    spread: SPREAD_OTHER,
    currentStart: null,
    projected: false,
    cycleDay: null,
    nextPeriod: null,
    ovulation: null,
    fertile: null,
    phase: null,
    irregular: false,
    gentleNote: false,
    hormonal,
  }

  // Length and uncertainty (steps 2–4)
  if (lengths.length >= CYCLE_LIMITS.minHistory) {
    base.source = 'history'
    base.cycleLength = Math.round(recencyWeightedMean(lengths))
    base.spread = Math.round(sampleSd(lengths))
  } else {
    base.spread = config.regularity === 'regular' ? SPREAD_REGULAR : SPREAD_OTHER
    if (config.avgCycleLength) {
      base.source = 'config'
      base.cycleLength = config.avgCycleLength
    } else if (lengths.length) {
      base.source = 'history'
      base.cycleLength = Math.round(mean(lengths))
    }
  }
  const bleeds = logged.flatMap((p) => (p.endDayKey ? [diffDays(p.startDayKey, p.endDayKey) + 1] : [])).slice(-CYCLE_LIMITS.window)
  base.periodLength =
    bleeds.length >= CYCLE_LIMITS.minHistory
      ? Math.round(mean(bleeds))
      : (config.avgPeriodLength ?? (bleeds.length ? Math.round(mean(bleeds)) : null))

  // Notes (steps 5 and the gentle note) — from the user's own cycles only
  base.irregular = lengths.length >= CYCLE_LIMITS.minHistory && Math.max(...lengths) - Math.min(...lengths) > regularityLimit(age)
  const last3 = valid.slice(-3)
  const outside = last3.filter((c) => c.length < CYCLE_LIMITS.normalMin || c.length > CYCLE_LIMITS.normalMax).length
  const ongoing = logged.at(-1)
  const longBleed =
    bleeds.slice(-3).some((d) => d > CYCLE_LIMITS.maxBleedDays) ||
    (!!ongoing && ongoing.endDayKey === null && diffDays(ongoing.startDayKey, today) + 1 > CYCLE_LIMITS.maxBleedDays)
  base.gentleNote = (last3.length === 3 && outside >= 2) || longBleed

  if (pregnant) return { ...base, status: 'paused' }

  // Where the current cycle began: the last logged start, else the onboarding date carried forward
  let currentStart: DayKey | null = ongoing?.startDayKey ?? null
  let projected = false
  if (!currentStart && config.lastPeriodStart && config.lastPeriodStart <= today) {
    currentStart = config.lastPeriodStart
    while (diffDays(currentStart, today) >= base.cycleLength + base.spread) {
      currentStart = addDays(currentStart, base.cycleLength)
      projected = true
    }
  }
  if (!currentStart) return base

  const likely = addDays(currentStart, base.cycleLength)
  const nextPeriod = { likely, from: addDays(likely, -base.spread), to: addDays(likely, base.spread) }
  const ovulation = hormonal
    ? null
    : {
        likely: addDays(likely, -OVULATION.likely),
        from: addDays(likely, -OVULATION.early - base.spread),
        to: addDays(likely, -OVULATION.late + base.spread),
      }
  const fertile = ovulation
    ? { from: maxDay(addDays(ovulation.from, -FERTILE_BEFORE), addDays(currentStart, 1)), to: addDays(ovulation.to, FERTILE_AFTER) }
    : null

  let phase: CyclePhase | null
  if (periodOn(logged, today)) phase = 'period'
  else if (hormonal) phase = null
  else if (today > nextPeriod.to) phase = 'late'
  else if (fertile && today >= fertile.from && today <= fertile.to) phase = 'fertile'
  else if (fertile && today < fertile.from) phase = 'follicular'
  else phase = 'luteal'

  return {
    ...base,
    status: 'ok',
    currentStart,
    projected,
    cycleDay: diffDays(currentStart, today) + 1,
    nextPeriod,
    ovulation,
    fertile,
    phase,
  }
}

const maxDay = (a: DayKey, b: DayKey) => (a > b ? a : b)

export type DayTone = 'period' | 'predicted' | 'range' | 'fertile' | 'late'

export interface CycleDayMark {
  tone?: DayTone
  /** A small sign under the number: logged spotting, or the estimated ovulation */
  marker?: 'spot' | 'ovulation'
}

/**
 * The cycle colour language of a day (DESIGN_SYSTEM §2.6): logged periods filled; the predicted period, its uncertain
 * range, the fertile window and lateness drawn as estimates; spotting and ovulation as small marks.
 */
export function dayMark(
  prediction: CyclePrediction,
  periods: readonly PeriodLike[],
  spotting: ReadonlySet<DayKey>,
  day: DayKey,
  today: DayKey,
): CycleDayMark {
  const mark: CycleDayMark = {}
  const logged = periodOn(periods, day)
  if (logged && (logged.endDayKey !== null || day <= today)) mark.tone = 'period'
  else if (prediction.status === 'ok' && prediction.nextPeriod && day > today) {
    const np = prediction.nextPeriod
    const coreEnd = addDays(np.likely, Math.max(0, (prediction.periodLength ?? 1) - 1))
    if (day >= np.likely && day <= coreEnd) mark.tone = 'predicted'
    else if (day >= np.from && day <= np.to) mark.tone = 'range'
    else if (prediction.fertile && day >= prediction.fertile.from && day <= prediction.fertile.to) mark.tone = 'fertile'
  } else if (
    prediction.status === 'ok' &&
    prediction.nextPeriod &&
    prediction.phase === 'late' &&
    day > prediction.nextPeriod.to &&
    day <= today
  ) {
    mark.tone = 'late'
  } else if (
    prediction.status === 'ok' &&
    prediction.fertile &&
    day >= prediction.fertile.from &&
    day <= prediction.fertile.to &&
    day <= today
  ) {
    mark.tone = 'fertile'
  }
  if (!mark.tone && spotting.has(day)) mark.marker = 'spot'
  if (prediction.ovulation && day === prediction.ovulation.likely) mark.marker = 'ovulation'
  return mark
}

/**
 * Days of the cycle on which each symptom was logged (statistics: "döngü gününe göre semptom sıklığı"). Only from the
 * user's own completed cycles, and only once there are three (PRD M09 X07).
 */
export function symptomDays(
  prediction: CyclePrediction,
  days: readonly { dayKey: DayKey; symptoms: readonly string[] }[],
): Map<string, { count: number; commonDays: number[] }> | null {
  const done = prediction.cycles.filter((c) => !c.excluded)
  if (done.length < CYCLE_LIMITS.minHistory) return null
  const perSymptom = new Map<string, number[]>()
  for (const d of days) {
    const cycle = done.find((c) => d.dayKey >= c.start && d.dayKey < addDays(c.start, c.length))
    if (!cycle) continue
    const cycleDay = diffDays(cycle.start, d.dayKey) + 1
    for (const s of d.symptoms) perSymptom.set(s, [...(perSymptom.get(s) ?? []), cycleDay])
  }
  const out = new Map<string, { count: number; commonDays: number[] }>()
  for (const [symptom, list] of perSymptom) {
    const tally = new Map<number, number>()
    for (const day of list) tally.set(day, (tally.get(day) ?? 0) + 1)
    const top = Math.max(...tally.values())
    out.set(symptom, {
      count: list.length,
      commonDays: [...tally]
        .filter(([, n]) => n === top)
        .map(([day]) => day)
        .sort((a, b) => a - b),
    })
  }
  return out
}
