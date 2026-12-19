import type { Table } from 'dexie'
import type { DayKey } from '../time'
import type { AppDB, RecordTableName } from './db'
import { DEFAULT_PROFILE, DEFAULT_SETTINGS } from './defaults'
import type { AppMetaKey, AppMetaRecord, BaseRecord, ErrorLogRecord, ProfileRecord, SettingsRecord } from './types'

export const SOFT_DELETE_RETENTION_DAYS = 30
export const ERROR_LOG_LIMIT = 200
const DAY_MS = 86_400_000

type AnyRecordTable = Table<BaseRecord, string>

/** Read helpers must hide soft-deleted rows (DATABASE §5). */
export const isLive = <T extends { deletedAt: number | null }>(r: T | undefined): r is T => !!r && r.deletedAt == null

export const liveOnly = <T extends { deletedAt: number | null }>(rows: T[]): T[] => rows.filter(isLive)

type SoftDeletable = Pick<Table<BaseRecord, string>, 'update'>

export async function softDelete(table: SoftDeletable, id: string, at: number = Date.now()): Promise<void> {
  await table.update(id, { deletedAt: at })
}

export async function restoreDeleted(table: SoftDeletable, id: string): Promise<void> {
  await table.update(id, { deletedAt: null })
}

/** Tables whose rows carry BaseRecord fields (everything except errorLog). */
export function recordTables(db: AppDB): AnyRecordTable[] {
  return db.tables.filter((t) => t.name !== 'errorLog') as unknown as AnyRecordTable[]
}

/**
 * Permanently removes rows soft-deleted more than 30 days ago. `deletedAt` is not indexed, so this scans;
 * it runs at most once a day (see runDailyPurge) and the tables are small.
 */
export async function purgeSoftDeleted(db: AppDB, now: number = Date.now()): Promise<number> {
  const cutoff = now - SOFT_DELETE_RETENTION_DAYS * DAY_MS
  let removed = 0
  for (const table of recordTables(db)) {
    const keys = (await table
      .filter((r) => r.deletedAt != null && r.deletedAt <= cutoff)
      .primaryKeys()) as string[]
    if (keys.length) {
      await table.bulkDelete(keys)
      removed += keys.length
    }
  }
  return removed
}

/** Purges once per calendar day (tracked in appMeta.lastPurgeAt). Returns rows removed, or null if skipped. */
export async function runDailyPurge(db: AppDB, now: number = Date.now()): Promise<number | null> {
  const last = await getMeta(db, 'lastPurgeAt')
  if (typeof last === 'number' && now - last < DAY_MS) return null
  const removed = await purgeSoftDeleted(db, now)
  await setMeta(db, 'lastPurgeAt', now)
  return removed
}

// ---------- appMeta ----------

export async function getMeta(db: AppDB, key: AppMetaKey): Promise<AppMetaRecord['value'] | undefined> {
  return (await db.appMeta.get(key))?.value
}

export async function setMeta(db: AppDB, key: AppMetaKey, value: AppMetaRecord['value']): Promise<void> {
  await db.transaction('rw', db.appMeta, async () => {
    const existing = await db.appMeta.get(key)
    if (existing) await db.appMeta.update(key, { value })
    else await db.appMeta.add({ id: key, value })
  })
}

// ---------- settings ----------

/** The settings singleton, with defaults for anything missing (older backups, first run before populate). */
export async function getSettings(db: AppDB): Promise<SettingsRecord> {
  const stored = await db.settings.get('settings')
  return mergeSettings(stored)
}

export function mergeSettings(stored: SettingsRecord | undefined): SettingsRecord {
  const base = { createdAt: 0, updatedAt: 0, deletedAt: null, rev: 0, ...structuredClone(DEFAULT_SETTINGS) }
  if (!stored) return base
  return {
    ...base,
    ...stored,
    quietHours: { ...base.quietHours, ...stored.quietHours },
    reminderCategories: { ...base.reminderCategories, ...stored.reminderCategories },
    checkin: { ...base.checkin, ...stored.checkin },
    weeklyReview: { ...base.weeklyReview, ...stored.weeklyReview },
    caffeine: { ...base.caffeine, ...stored.caffeine },
    water: { ...base.water, ...stored.water },
    body: { ...base.body, ...stored.body },
  }
}

export type SettingsPatch = Partial<Omit<SettingsRecord, keyof BaseRecord>>

export async function updateSettings(db: AppDB, patch: SettingsPatch): Promise<void> {
  await db.transaction('rw', db.settings, async () => {
    const existing = await db.settings.get('settings')
    if (existing) await db.settings.update('settings', patch)
    else await db.settings.add({ ...structuredClone(DEFAULT_SETTINGS), ...patch })
  })
}

export type ProfilePatch = Partial<Omit<ProfileRecord, keyof BaseRecord | 'id'>>

/** Every profile field is optional (PRD M01); an `undefined` value clears that field. */
export async function updateProfile(db: AppDB, patch: ProfilePatch): Promise<void> {
  await db.transaction('rw', db.profile, async () => {
    const existing = await db.profile.get('profile')
    if (existing) await db.profile.update('profile', patch)
    else await db.profile.add({ ...structuredClone(DEFAULT_PROFILE), ...patch })
  })
}

// ---------- error log ----------

/** Appends to the on-device error log and keeps only the newest 200 rows. Never leaves the device. */
export async function logError(db: AppDB, entry: Omit<ErrorLogRecord, 'seq' | 'at'> & { at?: number }): Promise<void> {
  await db.transaction('rw', db.errorLog, async () => {
    await db.errorLog.add({ ...entry, at: entry.at ?? Date.now() })
    const count = await db.errorLog.count()
    if (count > ERROR_LOG_LIMIT) {
      const oldest = await db.errorLog.orderBy('seq').limit(count - ERROR_LOG_LIMIT).primaryKeys()
      await db.errorLog.bulkDelete(oldest)
    }
  })
}

export type { RecordTableName }

// ---------- calendar helpers ----------

interface DayKeyedTable<T> {
  where(index: string): { between(lower: string, upper: string, includeLower: boolean, includeUpper: boolean): { toArray(): Promise<T[]> } }
}

/** Days that have live rows in a table with a `dayKey` index, inclusive range (calendar layer dots, PRD M19). */
export async function dayKeysWithRows<T extends { dayKey: DayKey; deletedAt: number | null }>(
  table: DayKeyedTable<T>,
  from: DayKey,
  to: DayKey,
): Promise<Set<DayKey>> {
  const rows = await table.where('dayKey').between(from, to, true, true).toArray()
  return new Set(rows.filter(isLive).map((r) => r.dayKey))
}
