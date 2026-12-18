import type { AppDB } from '../../../core/db/db'
import { timedEntry } from '../../../core/db/entries'
import { getSettings, isLive, restoreDeleted, softDelete } from '../../../core/db/repo'
import type { EntrySource, WaterContainerRecord, WaterGoalRecord, WaterLogRecord } from '../../../core/db/types'
import type { Undo } from '../../../core/nlp/types'
import { eachDayKey, toDayKey, type DayKey } from '../../../core/time'
import { computeWaterGoal, goalForDay, type WaterGoalSuggestion } from '../domain/goal'
import { tw } from '../i18n'

/** DATABASE §3.3: Bardak 200, Büyük bardak 300, Şişe 500. Names are stored, so they are written in Turkish once. */
const DEFAULT_CONTAINERS = [
  { key: 'glass', amountMl: 200 },
  { key: 'largeGlass', amountMl: 300 },
  { key: 'bottle', amountMl: 500 },
] as const

export const AMOUNT_LIMITS = { min: 25, max: 3000, step: 25 } as const

/** Seeds the default containers the first time the module is used. */
export async function ensureContainers(db: AppDB): Promise<void> {
  await db.transaction('rw', db.waterContainers, async () => {
    if ((await db.waterContainers.count()) > 0) return
    await db.waterContainers.bulkAdd(
      DEFAULT_CONTAINERS.map((c, order) => ({
        id: crypto.randomUUID(),
        name: tw(`containers.${c.key}`),
        amountMl: c.amountMl,
        icon: 'glass-water',
        order,
        isDefault: order === 0,
      })),
    )
  })
}

export async function listContainers(db: AppDB): Promise<WaterContainerRecord[]> {
  const rows = await db.waterContainers.toArray()
  return rows.filter(isLive).sort((a, b) => a.order - b.order)
}

export async function defaultContainer(db: AppDB): Promise<WaterContainerRecord | undefined> {
  const all = await listContainers(db)
  return all.find((c) => c.isDefault) ?? all[0]
}

export async function saveContainers(
  db: AppDB,
  rows: readonly { id?: string; name: string; amountMl: number; isDefault: boolean }[],
): Promise<void> {
  await db.transaction('rw', db.waterContainers, async () => {
    const existing = await listContainers(db)
    const keep = new Set(rows.map((r) => r.id).filter(Boolean))
    for (const old of existing) if (!keep.has(old.id)) await softDelete(db.waterContainers, old.id)
    for (const [order, r] of rows.entries()) {
      const fields = { name: r.name.trim(), amountMl: r.amountMl, isDefault: r.isDefault, order }
      if (r.id) await db.waterContainers.update(r.id, fields)
      else await db.waterContainers.add({ id: crypto.randomUUID(), icon: 'glass-water', ...fields })
    }
  })
}

export async function dayLogs(db: AppDB, dayKey: DayKey): Promise<WaterLogRecord[]> {
  const rows = await db.waterLogs.where('dayKey').equals(dayKey).toArray()
  return rows.filter(isLive).sort((a, b) => a.at - b.at)
}

export async function dayTotal(db: AppDB, dayKey: DayKey): Promise<number> {
  return (await dayLogs(db, dayKey)).reduce((sum, l) => sum + l.amountMl, 0)
}

/** Writes a log; the returned undo soft-deletes it again. */
export async function addWater(
  db: AppDB,
  amountMl: number,
  options: { at?: number; source: EntrySource; containerId?: string; note?: string },
): Promise<{ id: string; undo: Undo }> {
  const id = crypto.randomUUID()
  const time = await timedEntry(db, options.at ?? Date.now(), options.source)
  await db.waterLogs.add({ id, ...time, amountMl, containerId: options.containerId, note: options.note })
  return { id, undo: () => softDelete(db.waterLogs, id) }
}

export async function updateWater(db: AppDB, id: string, patch: { amountMl?: number; at?: number; note?: string }): Promise<void> {
  const row = await db.waterLogs.get(id)
  if (!row) return
  const time = patch.at !== undefined ? await timedEntry(db, patch.at, row.source) : null
  await db.waterLogs.update(id, {
    ...(patch.amountMl !== undefined ? { amountMl: patch.amountMl } : {}),
    ...(patch.note !== undefined ? { note: patch.note } : {}),
    ...(time ? { at: time.at, tzOffset: time.tzOffset, dayKey: time.dayKey } : {}),
  })
}

export async function removeWater(db: AppDB, id: string): Promise<Undo> {
  await softDelete(db.waterLogs, id)
  return () => restoreDeleted(db.waterLogs, id)
}

export interface DayGoal {
  goalMl: number
  /** null = no stored goal yet: the suggestion from the profile is in use */
  record: WaterGoalRecord | null
  suggestion: WaterGoalSuggestion
}

/** The goal in effect on `dayKey` (history-aware), falling back to the profile suggestion. */
export async function goalFor(db: AppDB, dayKey: DayKey): Promise<DayGoal> {
  const [goals, profile] = await Promise.all([db.waterGoals.toArray(), db.profile.get('profile')])
  const suggestion = computeWaterGoal({ gender: profile?.gender, specialStatus: profile?.specialStatus })
  const record = goalForDay(goals.filter(isLive), dayKey) ?? null
  return { goalMl: record?.goalMl ?? suggestion.recommendedMl, record, suggestion }
}

/** Stores a goal starting today; earlier days keep theirs (PRD M07 acceptance). */
export async function setGoal(db: AppDB, goalMl: number, suggestion: WaterGoalSuggestion, now = Date.now()): Promise<void> {
  const { dayStartMinutes } = await getSettings(db)
  const today = toDayKey(now, dayStartMinutes)
  await db.transaction('rw', db.waterGoals, async () => {
    const sameDay = (await db.waterGoals.where('effectiveFrom').equals(today).toArray()).filter(isLive)
    for (const g of sameDay) await softDelete(db.waterGoals, g.id)
    await db.waterGoals.add({
      id: crypto.randomUUID(),
      effectiveFrom: today,
      goalMl,
      recommendedMl: suggestion.recommendedMl,
      breakdown: suggestion.breakdown,
      isCustom: goalMl !== suggestion.recommendedMl,
    })
  })
}

/** Total and goal per day for a chart, from → to inclusive. */
export async function dailyTotals(db: AppDB, from: DayKey, to: DayKey): Promise<{ dayKey: DayKey; ml: number | null; goalMl: number }[]> {
  const [logs, goals, profile] = await Promise.all([
    db.waterLogs.where('dayKey').between(from, to, true, true).toArray(),
    db.waterGoals.toArray(),
    db.profile.get('profile'),
  ])
  const fallback = computeWaterGoal({ gender: profile?.gender, specialStatus: profile?.specialStatus }).recommendedMl
  const live = goals.filter(isLive)
  const sums = new Map<DayKey, number>()
  for (const l of logs.filter(isLive)) sums.set(l.dayKey, (sums.get(l.dayKey) ?? 0) + l.amountMl)
  return eachDayKey(from, to).map((dayKey) => ({
    dayKey,
    ml: sums.get(dayKey) ?? null,
    goalMl: goalForDay(live, dayKey)?.goalMl ?? fallback,
  }))
}

