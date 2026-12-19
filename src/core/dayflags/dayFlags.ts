import type { AppDB } from '../db/db'
import { isLive } from '../db/repo'
import type { DayFlagsRecord } from '../db/types'
import type { DayKey } from '../time'

export type DayFlag = 'hardDay' | 'sick' | 'restDay'
export type DayFlagSet = Pick<DayFlagsRecord, DayFlag>

/** Hard day / sick / rest day of one day (PRD X10); unset days have no row. */
export async function getDayFlags(db: AppDB, dayKey: DayKey): Promise<DayFlagsRecord | undefined> {
  const row = await db.dayFlags.where('dayKey').equals(dayKey).first()
  return isLive(row) ? row : undefined
}

export async function dayFlagsBetween(db: AppDB, from: DayKey, to: DayKey): Promise<Map<DayKey, DayFlagSet>> {
  const rows = (await db.dayFlags.where('dayKey').between(from, to, true, true).toArray()).filter(isLive)
  return new Map(rows.map((r) => [r.dayKey, { hardDay: r.hardDay, sick: r.sick, restDay: r.restDay }] as const))
}

/** Turns one flag on or off for a day (one tap from Today, PRD M06 "zor gün modu"). Returns how to put it back. */
export async function setDayFlag(db: AppDB, dayKey: DayKey, flag: DayFlag, on: boolean): Promise<() => Promise<void>> {
  return db.transaction('rw', db.dayFlags, async () => {
    const row = await db.dayFlags.where('dayKey').equals(dayKey).first()
    if (row) {
      const before = { hardDay: row.hardDay, sick: row.sick, restDay: row.restDay, deletedAt: row.deletedAt }
      await db.dayFlags.update(row.id, { [flag]: on, deletedAt: null })
      return async () => {
        await db.dayFlags.update(row.id, before)
      }
    }
    const id = crypto.randomUUID()
    await db.dayFlags.add({ id, dayKey, hardDay: false, sick: false, restDay: false, [flag]: on })
    return async () => {
      await db.dayFlags.update(id, { [flag]: !on })
    }
  })
}

export const anyFlag = (f: DayFlagSet | undefined) => !!f && (f.hardDay || f.sick || f.restDay)
