import type { AppDB } from '../../../core/db/db'
import { isLive, restoreDeleted, softDelete } from '../../../core/db/repo'
import type { HabitLogRecord, HabitRecord } from '../../../core/db/types'
import type { Undo } from '../../../core/nlp/types'
import type { DayKey } from '../../../core/time'
import type { DayFlags, HabitDayValue, HabitInput, HabitLike } from '../domain/habits'

export type HabitDraft = Pick<
  HabitRecord,
  'name' | 'icon' | 'family' | 'kind' | 'target' | 'unit' | 'frequency' | 'startDayKey' | 'reminderTime' | 'linkedMetric'
>

export async function listHabits(db: AppDB): Promise<HabitRecord[]> {
  return (await db.habits.toArray()).filter((h) => isLive(h) && !h.archived).sort((a, b) => a.order - b.order)
}

export async function getHabit(db: AppDB, id: string): Promise<HabitRecord | undefined> {
  const h = await db.habits.get(id)
  return isLive(h) ? h : undefined
}

export async function saveHabit(db: AppDB, { id: existing, ...draft }: HabitDraft & { id?: string }): Promise<string> {
  const fields = { ...draft, name: draft.name.trim(), target: draft.kind === 'boolean' ? 1 : Math.max(1, Math.round(draft.target)) }
  if (existing) {
    await db.habits.update(existing, fields)
    return existing
  }
  const id = crypto.randomUUID()
  await db.habits.add({ id, ...fields, archived: false, order: Date.now() })
  return id
}

export async function removeHabit(db: AppDB, id: string): Promise<Undo> {
  await softDelete(db.habits, id)
  return () => restoreDeleted(db.habits, id)
}

export async function logsBetween(db: AppDB, from: DayKey, to: DayKey): Promise<HabitLogRecord[]> {
  return (await db.habitLogs.where('dayKey').between(from, to, true, true).toArray()).filter(isLive)
}

async function logOf(db: AppDB, habitId: string, dayKey: DayKey): Promise<HabitLogRecord | undefined> {
  return (await db.habitLogs.where('[habitId+dayKey]').equals([habitId, dayKey]).toArray()).filter(isLive).at(0)
}

/** The day's values of one habit from its logs (one row per day; summed defensively). */
export function valuesOf(habitId: string, logs: readonly HabitLogRecord[]): Map<DayKey, HabitDayValue> {
  const out = new Map<DayKey, HabitDayValue>()
  for (const l of logs) {
    if (l.habitId !== habitId) continue
    const prev = out.get(l.dayKey)
    out.set(l.dayKey, {
      value: (prev?.value ?? 0) + (l.status === 'skipped' ? 0 : l.value),
      skipped: (prev?.skipped ?? false) || l.status === 'skipped',
    })
  }
  return out
}

/**
 * The domain input of a habit. A habit linked to a module metric (PRD M06 "modül bağlantısı") is evaluated as a yes/no
 * habit whose day counts as done when the metric reached its threshold — nothing is written, it marks itself.
 */
export function habitInput(
  habit: HabitRecord,
  logs: readonly HabitLogRecord[],
  flags: ReadonlyMap<DayKey, DayFlags>,
  weekStartsOn: 0 | 1,
  linked?: ReadonlyMap<DayKey, number>,
): HabitInput {
  if (habit.linkedMetric && linked) {
    const threshold = habit.linkedMetric.threshold
    const values = new Map<DayKey, HabitDayValue>()
    for (const [day, v] of linked) values.set(day, { value: v >= threshold ? 1 : 0, skipped: false })
    for (const [day, v] of valuesOf(habit.id, logs)) if (v.skipped) values.set(day, { value: 0, skipped: true })
    const asBoolean: HabitLike = { ...habit, kind: 'boolean', target: 1 }
    return { habit: asBoolean, values, flags, weekStartsOn }
  }
  return { habit, values: valuesOf(habit.id, logs), flags, weekStartsOn }
}

/** Writes the day's amount (a yes/no habit: 1 or 0); 0 removes the log. Undo restores the previous state. */
export async function setDayValue(db: AppDB, habit: HabitRecord, dayKey: DayKey, value: number, now = Date.now()): Promise<Undo> {
  return db.transaction('rw', db.habitLogs, async () => {
    const existing = await logOf(db, habit.id, dayKey)
    const before = existing ? { value: existing.value, status: existing.status, at: existing.at } : null
    const status: HabitLogRecord['status'] = value >= (habit.kind === 'boolean' ? 1 : habit.target) ? 'done' : 'partial'
    if (existing) {
      if (value <= 0) await softDelete(db.habitLogs, existing.id)
      else await db.habitLogs.update(existing.id, { value, status, at: now })
      return async () => {
        if (!before) return
        await db.habitLogs.update(existing.id, { ...before, deletedAt: null })
      }
    }
    if (value <= 0) return async () => {}
    const id = crypto.randomUUID()
    await db.habitLogs.add({ id, habitId: habit.id, dayKey, value, status, at: now })
    return () => softDelete(db.habitLogs, id)
  })
}

/** "İzin günü" for one habit: the day is skipped on purpose and never breaks the streak (X10). */
export async function toggleSkip(db: AppDB, habit: HabitRecord, dayKey: DayKey, now = Date.now()): Promise<Undo> {
  const existing = await logOf(db, habit.id, dayKey)
  if (existing?.status === 'skipped') {
    await softDelete(db.habitLogs, existing.id)
    return () => restoreDeleted(db.habitLogs, existing.id)
  }
  if (existing) {
    const before = { value: existing.value, status: existing.status }
    await db.habitLogs.update(existing.id, { value: 0, status: 'skipped', at: now })
    return () => db.habitLogs.update(existing.id, before).then(() => undefined)
  }
  const id = crypto.randomUUID()
  await db.habitLogs.add({ id, habitId: habit.id, dayKey, value: 0, status: 'skipped', at: now })
  return () => softDelete(db.habitLogs, id)
}
