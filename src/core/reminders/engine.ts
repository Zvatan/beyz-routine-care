import type { AppDB } from '../db/db'
import type { ReminderStateRecord, SettingsRecord } from '../db/types'
import { parseClock } from '../time'
import type { ReminderOccurrence } from './types'

/** Due = scheduled within the last 15 minutes; older (up to a day) = missed (ARCHITECTURE §13). */
export const DUE_WINDOW_MS = 15 * 60_000
export const MISSED_WINDOW_MS = 24 * 3_600_000
export const SNOOZE_MS = 15 * 60_000

export interface ReminderView {
  occurrence: ReminderOccurrence
  /** When it counts as due: the scheduled time, or the end of a snooze */
  at: number
}

/** Whether a clock time falls inside quiet hours; a range like 23:00–07:00 wraps past midnight. */
export function inQuietHours(clockMinutes: number, quiet: { start: string; end: string }): boolean {
  const start = parseClock(quiet.start)
  const end = parseClock(quiet.end)
  if (start === end) return false
  return start < end ? clockMinutes >= start && clockMinutes < end : clockMinutes >= start || clockMinutes < end
}

const clockOf = (at: number) => {
  const d = new Date(at)
  return d.getHours() * 60 + d.getMinutes()
}

/**
 * Splits computed occurrences into due (top banner) and missed (Today list). Nothing is ever marked "not done"
 * automatically: done and dismissed ones disappear, snoozed ones come back at `snoozeUntil`, categories switched off are
 * skipped, quiet hours hold the banner back. Each reminder source shows once: a newer occurrence hides older ones.
 */
export function classifyReminders(
  occurrences: readonly ReminderOccurrence[],
  states: ReadonlyMap<string, Pick<ReminderStateRecord, 'status' | 'snoozeUntil'>>,
  now: number,
  settings: Pick<SettingsRecord, 'reminderCategories' | 'quietHours'>,
): { due: ReminderView[]; missed: ReminderView[] } {
  const quiet = inQuietHours(clockOf(now), settings.quietHours)
  const latest = new Map<string, { view: ReminderView; due: boolean }>()
  for (const occurrence of occurrences) {
    if (!settings.reminderCategories[occurrence.category]) continue
    const state = states.get(occurrence.id)
    if (state?.status === 'done' || state?.status === 'dismissed') continue
    const at = state?.status === 'snoozed' && state.snoozeUntil ? state.snoozeUntil : occurrence.scheduledAt
    const age = now - at
    if (age < 0 || age > MISSED_WINDOW_MS) continue
    const due = age <= DUE_WINDOW_MS
    // During quiet hours a fresh reminder waits; it turns into "missed" once its window has passed
    if (due && quiet) continue
    const source = `${occurrence.moduleId}:${occurrence.refId}`
    const previous = latest.get(source)
    if (!previous || previous.view.at < at) latest.set(source, { view: { occurrence, at }, due })
  }
  const byNewest = (a: ReminderView, b: ReminderView) => b.at - a.at
  const all = [...latest.values()]
  return {
    due: all.filter((x) => x.due).map((x) => x.view).sort(byNewest),
    missed: all.filter((x) => !x.due).map((x) => x.view).sort(byNewest),
  }
}

export async function reminderStates(db: AppDB, ids: readonly string[]): Promise<Map<string, ReminderStateRecord>> {
  const rows = await db.reminderStates.bulkGet([...ids])
  return new Map(rows.filter((r): r is ReminderStateRecord => !!r).map((r) => [r.id, r]))
}

/** Records the answer to one occurrence (states are temporary and never backed up). */
export async function setReminderState(
  db: AppDB,
  occurrence: Pick<ReminderOccurrence, 'id' | 'moduleId' | 'refId' | 'scheduledAt'>,
  status: ReminderStateRecord['status'],
  now = Date.now(),
): Promise<void> {
  const fields = { status, snoozeUntil: status === 'snoozed' ? now + SNOOZE_MS : undefined }
  const existing = await db.reminderStates.get(occurrence.id)
  if (existing) await db.reminderStates.update(occurrence.id, fields)
  else await db.reminderStates.add({ id: occurrence.id, moduleId: occurrence.moduleId, refId: occurrence.refId, scheduledAt: occurrence.scheduledAt, ...fields })
}
