import type { AppDB } from '../../../core/db/db'
import { getSettings, isLive, restoreDeleted, softDelete } from '../../../core/db/repo'
import type { EntrySource, Interval, SleepSessionRecord } from '../../../core/db/types'
import type { Undo } from '../../../core/nlp/types'
import { addDays, parseClock, tzOffsetMinutes, type DayKey } from '../../../core/time'
import { attributeSleepDay, checkSleep, type SleepCheck } from '../domain/sleep'

export interface SleepDraft {
  id?: string
  type: SleepSessionRecord['type']
  start: number
  end: number | null
  awakenings: Interval[]
  quality?: number
  tags: string[]
  note?: string
}

/** Live sessions whose (wake) day is in [from, to]. */
export async function sessionsBetween(db: AppDB, from: DayKey, to: DayKey): Promise<SleepSessionRecord[]> {
  const rows = await db.sleepSessions.where('dayKey').between(from, to, true, true).toArray()
  return rows.filter(isLive).sort((a, b) => a.start - b.start)
}

export async function sessionsOfDay(db: AppDB, dayKey: DayKey): Promise<SleepSessionRecord[]> {
  return sessionsBetween(db, dayKey, dayKey)
}

/** The session still running ("Uyuyorum" pressed, "Uyandım" not yet). */
export async function ongoing(db: AppDB): Promise<SleepSessionRecord | undefined> {
  const rows = await db.sleepSessions.filter((s) => s.end === null && s.deletedAt == null).toArray()
  return rows.sort((a, b) => b.start - a.start)[0]
}

async function neighbours(db: AppDB, draft: SleepDraft): Promise<SleepSessionRecord[]> {
  const from = draft.start - 2 * 86_400_000
  const to = (draft.end ?? Date.now()) + 2 * 86_400_000
  const rows = await db.sleepSessions.where('start').between(from, to, true, true).toArray()
  return rows.filter((s) => isLive(s) && s.id !== draft.id)
}

/** Validates against PRD M08 rules (overlaps included). */
export async function validate(db: AppDB, draft: SleepDraft, now = Date.now()): Promise<SleepCheck> {
  return checkSleep(draft, await neighbours(db, draft), now)
}

/**
 * Saves a session (new or edited) after validation; `confirmed` accepts the "are you sure" cases. Returns the check
 * when it blocks, otherwise the id and how to undo.
 */
export async function saveSession(
  db: AppDB,
  draft: SleepDraft,
  options: { source: EntrySource; confirmed?: boolean },
): Promise<{ check: SleepCheck } | { id: string; undo: Undo }> {
  const check = await validate(db, draft)
  if (check.errors.length || (check.confirm.length && !options.confirmed)) return { check }
  const { dayStartMinutes } = await getSettings(db)
  const fields = {
    type: draft.type,
    start: draft.start,
    end: draft.end,
    tzOffset: tzOffsetMinutes(draft.start),
    dayKey: attributeSleepDay(draft, dayStartMinutes),
    awakenings: draft.awakenings.filter((a) => a.end > a.start),
    quality: draft.quality,
    tags: draft.tags,
    note: draft.note?.trim() || undefined,
  }
  if (draft.id) {
    const id = draft.id
    const before = await db.sleepSessions.get(id)
    await db.sleepSessions.update(id, fields)
    return {
      id,
      undo: async () => {
        if (before) await db.sleepSessions.put(before)
      },
    }
  }
  const id = crypto.randomUUID()
  await db.sleepSessions.add({ id, ...fields, source: options.source })
  return { id, undo: () => softDelete(db.sleepSessions, id) }
}

/** "Uyuyorum": a night session with no end yet (survives the app being closed — PRD M08 live mode). */
export async function startSleep(db: AppDB, type: SleepSessionRecord['type'] = 'night', now = Date.now()): Promise<{ id: string; undo: Undo }> {
  const { dayStartMinutes } = await getSettings(db)
  const id = crypto.randomUUID()
  const draft = { type, start: now, end: null }
  await db.sleepSessions.add({
    id,
    ...draft,
    tzOffset: tzOffsetMinutes(now),
    dayKey: attributeSleepDay(draft, dayStartMinutes),
    awakenings: [],
    tags: [],
    source: 'quickAdd',
  })
  return { id, undo: () => softDelete(db.sleepSessions, id) }
}

/** "Uyandım": closes the running session at `now` and moves it to the wake-up day. */
export async function wakeUp(db: AppDB, now = Date.now()): Promise<{ session: SleepSessionRecord; undo: Undo } | null> {
  const current = await ongoing(db)
  if (!current) return null
  const { dayStartMinutes } = await getSettings(db)
  const dayKey = attributeSleepDay({ ...current, end: now }, dayStartMinutes)
  await db.sleepSessions.update(current.id, { end: now, dayKey })
  return {
    session: { ...current, end: now, dayKey },
    undo: () => db.sleepSessions.update(current.id, { end: null, dayKey: current.dayKey }).then(() => undefined),
  }
}

export async function removeSession(db: AppDB, id: string): Promise<Undo> {
  await softDelete(db.sleepSessions, id)
  return () => restoreDeleted(db.sleepSessions, id)
}

/** Sessions of the last `days` days up to `today`. */
export async function recentSessions(db: AppDB, today: DayKey, days = 7): Promise<SleepSessionRecord[]> {
  return sessionsBetween(db, addDays(today, -(days - 1)), today)
}

/** Usual night length from the profile (bed → wake, across midnight); null without usual times. */
export function usualNightMin(usual: { bedtime: string; wake: string } | undefined): number | null {
  if (!usual) return null
  const bed = parseClock(usual.bedtime)
  const wake = parseClock(usual.wake)
  return ((wake - bed + 1440) % 1440) || null
}

/** PRD M08: the goal is the usual sleep length; 8 h until it is known. */
export const DEFAULT_GOAL_MIN = 8 * 60
