import type { AppDB } from '../../../core/db/db'
import { isLive, restoreDeleted, softDelete } from '../../../core/db/repo'
import type { CycleDayRecord, PeriodRecord } from '../../../core/db/types'
import { setModuleConfig } from '../../../core/modules/repo'
import type { Undo } from '../../../core/nlp/types'
import { dayKeyToDate, isDayKey, type DayKey } from '../../../core/time'
import { predictCycle, type CycleConfig, type CyclePrediction, type Regularity } from '../domain/cycle'

const REGULARITIES: readonly Regularity[] = ['regular', 'somewhat', 'irregular', 'unknown']

/** The onboarding answers in `modules.cycle.config`, validated (DATABASE §3.1). */
export async function getCycleConfig(db: AppDB): Promise<CycleConfig & { gentleDismissedFor?: DayKey }> {
  const raw = (await db.modules.get('cycle'))?.config ?? {}
  const num = (v: unknown, min: number, max: number) =>
    typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : undefined
  return {
    lastPeriodStart: isDayKey(raw.lastPeriodStart) ? raw.lastPeriodStart : undefined,
    avgPeriodLength: num(raw.avgPeriodLength, 1, 15),
    avgCycleLength: num(raw.avgCycleLength, 15, 90),
    regularity: REGULARITIES.find((r) => r === raw.regularity),
    hormonalContraception: raw.hormonalContraception === true,
    gentleDismissedFor: isDayKey(raw.gentleDismissedFor) ? raw.gentleDismissedFor : undefined,
  }
}

export async function saveCycleConfig(db: AppDB, patch: Partial<CycleConfig> & { gentleDismissedFor?: DayKey }): Promise<void> {
  await setModuleConfig(db, 'cycle', patch)
}

export async function listPeriods(db: AppDB): Promise<PeriodRecord[]> {
  return (await db.periods.orderBy('startDayKey').toArray()).filter(isLive)
}

/** "Regl başladı" on `dayKey`. Nothing new when a period is already running or covers that day. */
export async function startPeriod(db: AppDB, dayKey: DayKey): Promise<{ id: string; undo: Undo } | null> {
  return db.transaction('rw', db.periods, async () => {
    const all = (await db.periods.toArray()).filter(isLive)
    if (all.some((p) => p.endDayKey === null || (p.startDayKey <= dayKey && (p.endDayKey ?? dayKey) >= dayKey))) return null
    const id = crypto.randomUUID()
    await db.periods.add({ id, startDayKey: dayKey, endDayKey: null })
    return { id, undo: () => softDelete(db.periods, id) }
  })
}

/** "Regl bitti" on `dayKey`: closes the running period (never before its start). */
export async function endPeriod(db: AppDB, dayKey: DayKey): Promise<{ undo: Undo } | null> {
  const running = (await listPeriods(db)).find((p) => p.endDayKey === null && p.startDayKey <= dayKey)
  if (!running) return null
  await db.periods.update(running.id, { endDayKey: dayKey })
  return { undo: () => db.periods.update(running.id, { endDayKey: null }).then(() => undefined) }
}

/** Edits a period's days (start ≤ end; an empty end keeps it running). */
export async function savePeriod(
  db: AppDB,
  period: { id?: string; startDayKey: DayKey; endDayKey: DayKey | null; note?: string },
): Promise<string> {
  const end = period.endDayKey && period.endDayKey < period.startDayKey ? period.startDayKey : period.endDayKey
  if (period.id) {
    await db.periods.update(period.id, { startDayKey: period.startDayKey, endDayKey: end, note: period.note })
    return period.id
  }
  const id = crypto.randomUUID()
  await db.periods.add({ id, startDayKey: period.startDayKey, endDayKey: end, note: period.note })
  return id
}

export async function removePeriod(db: AppDB, id: string): Promise<Undo> {
  await softDelete(db.periods, id)
  return () => restoreDeleted(db.periods, id)
}

export async function cycleDaysBetween(db: AppDB, from: DayKey, to: DayKey): Promise<CycleDayRecord[]> {
  return (await db.cycleDays.where('dayKey').between(from, to, true, true).toArray()).filter(isLive)
}

export async function getCycleDay(db: AppDB, dayKey: DayKey): Promise<CycleDayRecord | undefined> {
  const row = await db.cycleDays.where('dayKey').equals(dayKey).first()
  return isLive(row) ? row : undefined
}

export type CycleDayDraft = Pick<CycleDayRecord, 'flow' | 'symptoms' | 'discharge' | 'note'>

/**
 * The day's flow, symptoms, discharge and note (one row per day). `dayKey` is unique in the table, so a row deleted
 * earlier is brought back rather than added again. An empty day removes the row. Undo restores the previous state.
 */
export async function saveCycleDay(db: AppDB, dayKey: DayKey, draft: CycleDayDraft): Promise<Undo> {
  return db.transaction('rw', db.cycleDays, async () => {
    const row = await db.cycleDays.where('dayKey').equals(dayKey).first()
    const empty = !draft.flow && draft.symptoms.length === 0 && !draft.discharge && !draft.note?.trim()
    const fields = { flow: draft.flow, symptoms: [...draft.symptoms], discharge: draft.discharge, note: draft.note?.trim() || undefined }
    if (row) {
      const before = { flow: row.flow, symptoms: row.symptoms, discharge: row.discharge, note: row.note, deletedAt: row.deletedAt }
      if (empty) await softDelete(db.cycleDays, row.id)
      else await db.cycleDays.update(row.id, { ...fields, deletedAt: null })
      return async () => {
        await db.cycleDays.update(row.id, before)
      }
    }
    if (empty) return async () => {}
    const id = crypto.randomUUID()
    await db.cycleDays.add({ id, dayKey, ...fields })
    return () => softDelete(db.cycleDays, id)
  })
}

/** Whole years from a birth date to a day (FIGO's age bands, [R7]). */
export function ageOn(birthDate: string | undefined, day: DayKey): number | undefined {
  if (!birthDate || !isDayKey(birthDate)) return undefined
  const b = dayKeyToDate(birthDate)
  const d = dayKeyToDate(day)
  let age = d.getFullYear() - b.getFullYear()
  if (d.getMonth() < b.getMonth() || (d.getMonth() === b.getMonth() && d.getDate() < b.getDate())) age--
  return age >= 0 ? age : undefined
}

/** Everything the screens need, from the live tables (a read for `useLiveQuery`). */
export async function loadCycle(
  db: AppDB,
  today: DayKey,
): Promise<{ prediction: CyclePrediction; periods: PeriodRecord[]; config: Awaited<ReturnType<typeof getCycleConfig>> }> {
  const [periods, config, profile] = await Promise.all([listPeriods(db), getCycleConfig(db), db.profile.get('profile')])
  const prediction = predictCycle({
    periods,
    config,
    today,
    age: ageOn(profile?.birthDate, today),
    pregnant: profile?.specialStatus === 'pregnant',
  })
  return { prediction, periods, config }
}
