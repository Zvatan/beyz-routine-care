import type { AppDB } from '../db/db'
import { isLive } from '../db/repo'
import type { CheckinRecord, ProfileRecord, SettingsRecord } from '../db/types'
import { i18n } from '../i18n/i18n'
import { occurrenceId, type ReminderOccurrence } from '../reminders/types'
import { dayKeyToDate, parseClock, type DayKey } from '../time'

export type CheckinKind = CheckinRecord['kind']

const DAY = 1440
/** Minutes since the day start, so 01:00 sorts after 23:00 in the user's day */
const sinceStart = (clock: number, dayStart: number) => (((clock - dayStart) % DAY) + DAY) % DAY

/** Whether a check-in is offered now (PRD §6.2): morning from the day start until 12:00, evening from 18:00 to the end. */
export function inCheckinWindow(kind: CheckinKind, clockMinutes: number, dayStartMinutes: number, windows: SettingsRecord['checkin']): boolean {
  const now = sinceStart(clockMinutes, dayStartMinutes)
  return kind === 'morning'
    ? now < sinceStart(parseClock(windows.morningEnd), dayStartMinutes)
    : now >= sinceStart(parseClock(windows.eveningStart), dayStartMinutes)
}

export async function getCheckin(db: AppDB, kind: CheckinKind, dayKey: DayKey): Promise<CheckinRecord | undefined> {
  const rows = await db.checkins.where('[kind+dayKey]').equals([kind, dayKey]).toArray()
  return rows.filter(isLive).at(0)
}

/** Opens today's check-in, or the one left halfway (its passed steps are kept). */
export async function startCheckin(db: AppDB, kind: CheckinKind, dayKey: DayKey, now = Date.now()): Promise<CheckinRecord> {
  return db.transaction('rw', db.checkins, async () => {
    const existing = await getCheckin(db, kind, dayKey)
    if (existing) return existing
    const id = crypto.randomUUID()
    await db.checkins.add({ id, kind, dayKey, startedAt: now, steps: {}, passedSteps: [] })
    const created = await db.checkins.get(id)
    if (!created) throw new Error('check-in not created')
    return created
  })
}

/** A step was answered or skipped: a reopened check-in continues after it. */
export async function passStep(db: AppDB, id: string, stepId: string): Promise<void> {
  const row = await db.checkins.get(id)
  if (!row || row.passedSteps?.includes(stepId)) return
  await db.checkins.update(id, { passedSteps: [...(row.passedSteps ?? []), stepId] })
}

export async function saveCheckinSteps(db: AppDB, id: string, patch: Partial<CheckinRecord['steps']>): Promise<void> {
  const row = await db.checkins.get(id)
  if (row) await db.checkins.update(id, { steps: { ...row.steps, ...patch } })
}

export async function completeCheckin(db: AppDB, id: string, now = Date.now()): Promise<void> {
  await db.checkins.update(id, { completedAt: now })
}

/** First step not passed yet, or null when every step is behind. */
export function resumeIndex(stepIds: readonly string[], passed: readonly string[] = []): number | null {
  const i = stepIds.findIndex((id) => !passed.includes(id))
  return i < 0 ? null : i
}

/** Absolute time of a clock moment within the user's day (00:30 after a 04:00 start is the next calendar day). */
function momentOf(dayKey: DayKey, clock: number, dayStart: number): number {
  const d = dayKeyToDate(dayKey)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + (clock < dayStart ? 1 : 0), 0, clock).getTime()
}

/**
 * Check-in reminders (PRD §6.2): morning 30 minutes after the usual wake time while the morning window is open,
 * evening 90 minutes before the usual bedtime but not before the evening window. None once the check-in is done, and
 * the morning one ends with its window (it cannot be missed any more after that).
 */
export async function checkinReminders(
  db: AppDB,
  dayKey: DayKey,
  settings: SettingsRecord,
  profile?: ProfileRecord,
  nowClock?: number,
): Promise<ReminderOccurrence[]> {
  const dayStart = settings.dayStartMinutes
  const [morning, evening] = await Promise.all([getCheckin(db, 'morning', dayKey), getCheckin(db, 'evening', dayKey)])
  const out: ReminderOccurrence[] = []
  const wake = parseClock(profile?.usualSleep?.wake ?? '07:30') + 30
  const morningOpen = nowClock === undefined || inCheckinWindow('morning', nowClock, dayStart, settings.checkin)
  if (!morning?.completedAt && morningOpen && inCheckinWindow('morning', wake % DAY, dayStart, settings.checkin)) {
    const scheduledAt = momentOf(dayKey, wake % DAY, dayStart)
    out.push({ id: occurrenceId('core', 'checkin.morning', scheduledAt), moduleId: 'core', refId: 'checkin.morning', scheduledAt, category: 'checkins', title: i18n.t('reminders.checkinMorning'), route: '/?checkin=morning' })
  }
  const bed = (parseClock(profile?.usualSleep?.bedtime ?? '23:00') - 90 + DAY) % DAY
  const eveningStart = parseClock(settings.checkin.eveningStart)
  const evening90 = sinceStart(bed, dayStart) >= sinceStart(eveningStart, dayStart) ? bed : eveningStart
  if (!evening?.completedAt) {
    const scheduledAt = momentOf(dayKey, evening90, dayStart)
    out.push({ id: occurrenceId('core', 'checkin.evening', scheduledAt), moduleId: 'core', refId: 'checkin.evening', scheduledAt, category: 'checkins', title: i18n.t('reminders.checkinEvening'), route: '/?checkin=evening' })
  }
  return out
}
