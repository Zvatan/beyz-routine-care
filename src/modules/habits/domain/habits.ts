import type { HabitRecord } from '../../../core/db/types'
import { addDays, dayKeyToDate, diffDays, eachDayKey, startOfWeek, weekday, type DayKey } from '../../../core/time'

/**
 * Habit logic (PRD M06 + X10): flexible streaks counted in successful *periods*, the 30-day consistency score as the
 * main figure, and the hard-day mode. Pure functions over plain values — the repository turns records into these.
 */

/** What happened on one day: the logged amount (1 for a yes/no habit) and whether the habit was skipped ("İzin günü"). */
export interface HabitDayValue {
  value: number
  skipped: boolean
}

/** Day flags from Today (`dayFlags`): any of them protects the day; hard and sick days also halve the targets. */
export interface DayFlags {
  hardDay: boolean
  sick: boolean
  restDay: boolean
}

export type HabitLike = Pick<HabitRecord, 'kind' | 'target' | 'frequency' | 'startDayKey'>

export type DayStatus = 'done' | 'partial' | 'skipped' | 'protected' | 'none' | 'notScheduled'

export type PeriodStatus = 'success' | 'missed' | 'protected' | 'open'

export interface HabitPeriod {
  start: DayKey
  end: DayKey
  /** Successful days needed in the period (1 for day-based habits) */
  required: number
  done: number
  status: PeriodStatus
}

export interface HabitInput {
  habit: HabitLike
  values: ReadonlyMap<DayKey, HabitDayValue>
  flags: ReadonlyMap<DayKey, DayFlags>
  weekStartsOn?: 0 | 1
}

const isProtectedDay = (f: DayFlags | undefined) => !!f && (f.hardDay || f.sick || f.restDay)

/** The day's target: hard and sick days ask for half (rounded up, at least 1) — "hedefleri küçült" (X10). */
export function targetOn(habit: Pick<HabitLike, 'kind' | 'target'>, flags?: DayFlags): number {
  const target = habit.kind === 'boolean' ? 1 : Math.max(1, habit.target)
  if (flags && (flags.hardDay || flags.sick) && habit.kind !== 'boolean') return Math.max(1, Math.ceil(target / 2))
  return target
}

const periodic = (h: HabitLike) => h.frequency.type === 'timesPerWeek' || h.frequency.type === 'timesPerMonth'

/** Whether the habit is expected on this day. "X times a week/month" habits can be done on any day. */
export function isScheduledDay(habit: HabitLike, dayKey: DayKey): boolean {
  if (dayKey < habit.startDayKey) return false
  const f = habit.frequency
  switch (f.type) {
    case 'daily':
    case 'timesPerWeek':
    case 'timesPerMonth':
      return true
    case 'weekdays':
      return (f.days ?? []).includes(weekday(dayKey))
    case 'everyNDays':
      return diffDays(habit.startDayKey, dayKey) % Math.max(1, Math.floor(f.n ?? 1)) === 0
  }
}

function dayDone(input: HabitInput, dayKey: DayKey): boolean {
  const v = input.values.get(dayKey)
  return !!v && !v.skipped && v.value >= targetOn(input.habit, input.flags.get(dayKey))
}

/** A day's state for the list and the history strip. */
export function dayStatus(input: HabitInput, dayKey: DayKey): DayStatus {
  const v = input.values.get(dayKey)
  if (dayDone(input, dayKey)) return 'done'
  if (!isScheduledDay(input.habit, dayKey) && !periodic(input.habit)) return 'notScheduled'
  if (v?.skipped) return 'skipped'
  if (v && v.value > 0) return 'partial'
  if (isProtectedDay(input.flags.get(dayKey))) return 'protected'
  return 'none'
}

/** The period containing `dayKey`: the day itself, or its week / calendar month for "X times" habits. */
export function periodBounds(habit: HabitLike, dayKey: DayKey, weekStartsOn: 0 | 1 = 1): { start: DayKey; end: DayKey } {
  if (habit.frequency.type === 'timesPerWeek') {
    const start = startOfWeek(dayKey, weekStartsOn)
    return { start, end: addDays(start, 6) }
  }
  if (habit.frequency.type === 'timesPerMonth') {
    const d = dayKeyToDate(dayKey)
    const first = addDays(dayKey, 1 - d.getDate())
    const last = addDays(first, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - 1)
    return { start: first, end: last }
  }
  return { start: dayKey, end: dayKey }
}

/** Evaluates one period as of `today`. Protected days lower what an "X times" period asks for, and never break it. */
export function evaluatePeriod(input: HabitInput, bounds: { start: DayKey; end: DayKey }, today: DayKey): HabitPeriod {
  const { habit } = input
  const days = eachDayKey(bounds.start < habit.startDayKey ? habit.startDayKey : bounds.start, bounds.end)
  const done = days.filter((d) => d <= today && dayDone(input, d)).length
  const open = bounds.end >= today

  if (!periodic(habit)) {
    const day = bounds.start
    const status: PeriodStatus =
      done >= 1
        ? 'success'
        : open
          ? 'open'
          : input.values.get(day)?.skipped || isProtectedDay(input.flags.get(day))
            ? 'protected'
            : 'missed'
    return { ...bounds, required: 1, done, status }
  }

  const times = Math.max(1, Math.floor(habit.frequency.times ?? 1))
  const excused = days.filter((d) => d <= today && (input.values.get(d)?.skipped || isProtectedDay(input.flags.get(d)))).length
  // A period that started before the habit asks only for its share of the days
  const share = days.length / (diffDays(bounds.start, bounds.end) + 1)
  const required = Math.max(0, Math.ceil(times * share) - excused)
  let status: PeriodStatus
  if (required === 0) status = done > 0 ? 'success' : open ? 'open' : 'protected'
  else if (done >= required) status = 'success'
  else status = open ? 'open' : 'missed'
  return { ...bounds, required, done, status }
}

/** Periods from the one containing `from` to the one containing `to` (scheduled days only for day-based habits). */
export function habitPeriods(input: HabitInput, from: DayKey, to: DayKey, today: DayKey): HabitPeriod[] {
  const { habit, weekStartsOn = 1 } = input
  const start = from < habit.startDayKey ? habit.startDayKey : from
  const out: HabitPeriod[] = []
  if (to < start) return out
  if (!periodic(habit)) {
    for (const d of eachDayKey(start, to)) if (isScheduledDay(habit, d)) out.push(evaluatePeriod(input, { start: d, end: d }, today))
    return out
  }
  for (let b = periodBounds(habit, start, weekStartsOn); b.start <= to; b = periodBounds(habit, addDays(b.end, 1), weekStartsOn)) {
    out.push(evaluatePeriod(input, b, today))
  }
  return out
}

/**
 * Flexible streak (X10): successful periods in a row up to today. The open period counts once it succeeds and never
 * breaks the streak; protected periods (hard, sick or rest days, skipped days) are passed over without breaking it.
 */
export function streak(input: HabitInput, today: DayKey, lookbackDays = 730): number {
  const periods = habitPeriods(input, addDays(today, -lookbackDays), today, today)
  let count = 0
  for (let i = periods.length - 1; i >= 0; i--) {
    const p = periods[i]
    if (!p) break
    if (p.status === 'success') count++
    else if (p.status === 'missed') break
  }
  return count
}

/**
 * Consistency over the last `days` days (the habit's main figure, PRD M06): successful periods ÷ periods that count —
 * finished periods plus the open one once it succeeded. Protected periods are left out. Null when nothing counts yet.
 */
export function consistency(input: HabitInput, today: DayKey, days = 30): number | null {
  const periods = habitPeriods(input, addDays(today, -(days - 1)), today, today)
  let success = 0
  let missed = 0
  for (const p of periods) {
    if (p.status === 'success') success++
    else if (p.status === 'missed') missed++
  }
  const total = success + missed
  return total ? success / total : null
}

/** Progress of today's period, for the list ("2 / 3 bu hafta"). */
export function currentPeriod(input: HabitInput, today: DayKey): HabitPeriod {
  return evaluatePeriod(input, periodBounds(input.habit, today, input.weekStartsOn ?? 1), today)
}
