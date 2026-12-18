import type { AppDB } from '../../../core/db/db'
import { timedEntry } from '../../../core/db/entries'
import { isLive, restoreDeleted, softDelete } from '../../../core/db/repo'
import type { EntrySource, MoodEntryRecord } from '../../../core/db/types'
import type { Undo } from '../../../core/nlp/types'
import { addDays, eachDayKey, type DayKey } from '../../../core/time'

export interface MoodDraft {
  mood?: number
  energy?: number
  emotions: string[]
  contexts: string[]
  note?: string
  at?: number
}

export async function dayEntries(db: AppDB, dayKey: DayKey): Promise<MoodEntryRecord[]> {
  const rows = await db.moodEntries.where('dayKey').equals(dayKey).toArray()
  return rows.filter(isLive).sort((a, b) => a.at - b.at)
}

export async function addMood(db: AppDB, draft: MoodDraft, source: EntrySource): Promise<{ id: string; undo: Undo }> {
  const id = crypto.randomUUID()
  const time = await timedEntry(db, draft.at ?? Date.now(), source)
  await db.moodEntries.add({
    id,
    ...time,
    mood: draft.mood,
    energy: draft.energy,
    emotions: draft.emotions,
    contexts: draft.contexts,
    note: draft.note?.trim() || undefined,
  })
  return { id, undo: () => softDelete(db.moodEntries, id) }
}

export async function updateMood(db: AppDB, id: string, draft: MoodDraft): Promise<void> {
  const row = await db.moodEntries.get(id)
  if (!row) return
  const time = draft.at !== undefined && draft.at !== row.at ? await timedEntry(db, draft.at, row.source) : null
  await db.moodEntries.update(id, {
    mood: draft.mood,
    energy: draft.energy,
    emotions: draft.emotions,
    contexts: draft.contexts,
    note: draft.note?.trim() || undefined,
    ...(time ? { at: time.at, tzOffset: time.tzOffset, dayKey: time.dayKey } : {}),
  })
}

export async function removeMood(db: AppDB, id: string): Promise<Undo> {
  await softDelete(db.moodEntries, id)
  return () => restoreDeleted(db.moodEntries, id)
}

const mean = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : null)

/** PRD M10: several entries a day; the day's value is the average. */
export function dayAverages(entries: readonly MoodEntryRecord[]): { mood: number | null; energy: number | null } {
  return {
    mood: mean(entries.map((e) => e.mood).filter((v): v is number => typeof v === 'number')),
    energy: mean(entries.map((e) => e.energy).filter((v): v is number => typeof v === 'number')),
  }
}

/** Daily averages from → to (inclusive). */
export async function dailyAverages(db: AppDB, from: DayKey, to: DayKey): Promise<{ dayKey: DayKey; mood: number | null; energy: number | null }[]> {
  const rows = (await db.moodEntries.where('dayKey').between(from, to, true, true).toArray()).filter(isLive)
  return eachDayKey(from, to).map((dayKey) => ({ dayKey, ...dayAverages(rows.filter((r) => r.dayKey === dayKey)) }))
}

/**
 * PRD M10: a sustained low mood only earns a gentle supportive note — no diagnosis, no scales. "Sustained" = at least
 * 5 of the last 7 days recorded and their average mood ≤ 2.
 */
export async function isLowStretch(db: AppDB, today: DayKey): Promise<boolean> {
  const days = (await dailyAverages(db, addDays(today, -6), today)).filter((d) => d.mood !== null)
  if (days.length < 5) return false
  const avg = mean(days.map((d) => d.mood ?? 0)) ?? 0
  return avg <= 2
}
