import type { AppDB } from '../../../core/db/db'
import { timedEntry } from '../../../core/db/entries'
import { isLive, restoreDeleted, softDelete } from '../../../core/db/repo'
import type { CaffeineDrinkRecord, CaffeineLogRecord, EntrySource } from '../../../core/db/types'
import type { Undo } from '../../../core/nlp/types'
import { eachDayKey, type DayKey } from '../../../core/time'
import { caffeineNotes, DRINK_LIBRARY, servingMg, type CaffeineNote } from '../domain/caffeine'
import { tw } from '../i18n'

/** Seeds the sourced drink library once; built-in drinks keep their library id (stable for NLP). */
export async function ensureDrinks(db: AppDB): Promise<void> {
  await db.transaction('rw', db.caffeineDrinks, async () => {
    if ((await db.caffeineDrinks.count()) > 0) return
    await db.caffeineDrinks.bulkAdd(
      DRINK_LIBRARY.map((d, order) => ({
        id: d.id,
        name: tw(`drinks.${d.id}`),
        defaultVolumeMl: d.defaultVolumeMl,
        mgPerServing: d.mgPerServing,
        icon: d.icon,
        order,
        isBuiltIn: true,
        sourceId: d.sourceId,
      })),
    )
  })
}

export async function listDrinks(db: AppDB): Promise<CaffeineDrinkRecord[]> {
  return (await db.caffeineDrinks.toArray()).filter(isLive).sort((a, b) => a.order - b.order)
}

export async function dayLogs(db: AppDB, dayKey: DayKey): Promise<CaffeineLogRecord[]> {
  return (await db.caffeineLogs.where('dayKey').equals(dayKey).toArray()).filter(isLive).sort((a, b) => a.at - b.at)
}

/**
 * Logs `servings` of a drink. The name and mg are copied into the log, so editing the drink later never changes the
 * past (DATABASE §3.3). Returns the information notes for the day (single dose > 200 mg, over the daily limit).
 */
export async function addCaffeine(
  db: AppDB,
  drink: Pick<CaffeineDrinkRecord, 'id' | 'name' | 'defaultVolumeMl' | 'mgPerServing'>,
  options: { servings?: number; at?: number; source: EntrySource; dailyLimitMg?: number },
): Promise<{ id: string; mg: number; undo: Undo; notes: CaffeineNote[] }> {
  const servings = options.servings ?? 1
  const mg = servingMg(drink.mgPerServing, servings)
  const id = crypto.randomUUID()
  const time = await timedEntry(db, options.at ?? Date.now(), options.source)
  await db.caffeineLogs.add({ id, ...time, drinkId: drink.id, name: drink.name, volumeMl: Math.round(drink.defaultVolumeMl * servings), mg })
  const day = await dayLogs(db, time.dayKey)
  return { id, mg, undo: () => softDelete(db.caffeineLogs, id), notes: caffeineNotes(day, mg, options.dailyLimitMg) }
}

export async function updateCaffeine(db: AppDB, id: string, patch: { mg?: number; at?: number }): Promise<void> {
  const row = await db.caffeineLogs.get(id)
  if (!row) return
  const time = patch.at !== undefined ? await timedEntry(db, patch.at, row.source) : null
  await db.caffeineLogs.update(id, {
    ...(patch.mg !== undefined ? { mg: patch.mg } : {}),
    ...(time ? { at: time.at, tzOffset: time.tzOffset, dayKey: time.dayKey } : {}),
  })
}

export async function removeCaffeine(db: AppDB, id: string): Promise<Undo> {
  await softDelete(db.caffeineLogs, id)
  return () => restoreDeleted(db.caffeineLogs, id)
}

export async function dailyTotals(db: AppDB, from: DayKey, to: DayKey): Promise<{ dayKey: DayKey; mg: number | null }[]> {
  const rows = (await db.caffeineLogs.where('dayKey').between(from, to, true, true).toArray()).filter(isLive)
  const sums = new Map<DayKey, number>()
  for (const r of rows) sums.set(r.dayKey, (sums.get(r.dayKey) ?? 0) + r.mg)
  return eachDayKey(from, to).map((dayKey) => ({ dayKey, mg: sums.get(dayKey) ?? null }))
}

/** Edits the drink list: built-in drinks can be renamed or re-valued, custom ones also removed. */
export async function saveDrinks(
  db: AppDB,
  rows: readonly { id?: string; name: string; defaultVolumeMl: number; mgPerServing: number }[],
): Promise<void> {
  await db.transaction('rw', db.caffeineDrinks, async () => {
    const existing = await listDrinks(db)
    const keep = new Set(rows.map((r) => r.id).filter(Boolean))
    for (const old of existing) if (!keep.has(old.id) && !old.isBuiltIn) await softDelete(db.caffeineDrinks, old.id)
    for (const [order, r] of rows.entries()) {
      const fields = { name: r.name.trim(), defaultVolumeMl: r.defaultVolumeMl, mgPerServing: r.mgPerServing, order }
      if (r.id) await db.caffeineDrinks.update(r.id, fields)
      else await db.caffeineDrinks.add({ id: crypto.randomUUID(), icon: 'coffee', isBuiltIn: false, ...fields })
    }
  })
}
