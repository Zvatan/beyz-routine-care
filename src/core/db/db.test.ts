import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { openTestDb } from '../../test/db'
import { parseDayKey } from '../time'
import type { AppDB } from './db'
import {
  ERROR_LOG_LIMIT,
  getMeta,
  getSettings,
  isLive,
  liveOnly,
  logError,
  mergeSettings,
  purgeSoftDeleted,
  restoreDeleted,
  runDailyPurge,
  setMeta,
  softDelete,
  updateSettings,
} from './repo'
import { SCHEMA_V1, SCHEMA_VERSION } from './schema'
import type { SettingsRecord, WaterLogRecord } from './types'

const DAY = 86_400_000
const T0 = new Date(2026, 11, 17, 12, 0).getTime()

function waterLog(id: string, amountMl = 250): Omit<WaterLogRecord, 'createdAt' | 'updatedAt' | 'deletedAt' | 'rev'> {
  return { id, at: T0, tzOffset: 180, dayKey: parseDayKey('2026-12-17'), source: 'manual', amountMl }
}

let db: AppDB

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(T0)
  db = await openTestDb()
})

afterEach(async () => {
  db.close()
  vi.useRealTimers()
})

describe('schema v1', () => {
  it('creates every table with its indexes', () => {
    expect(db.verno).toBe(SCHEMA_VERSION)
    expect(db.tables.map((t) => t.name).sort()).toEqual(Object.keys(SCHEMA_V1).sort())
    const tasks = db.table('tasks').schema
    expect(tasks.indexes.map((i) => i.name)).toEqual(
      expect.arrayContaining(['status', 'dueDayKey', 'tags', '[status+dueDayKey]']),
    )
    expect(db.table('cycleDays').schema.idxByName.dayKey?.unique).toBe(true)
    expect(db.table('errorLog').schema.primKey.auto).toBe(true)
  })

  it('seeds app meta, settings and profile on first open', async () => {
    expect(await getMeta(db, 'schemaVersion')).toBe(SCHEMA_VERSION)
    expect(await getMeta(db, 'firstRunAt')).toBe(T0)
    expect(typeof (await getMeta(db, 'installId'))).toBe('string')
    const settings = await db.settings.get('settings')
    expect(settings?.dayStartMinutes).toBe(240)
    expect(settings?.hideNotificationContent).toBe(true)
    expect((await db.profile.get('profile'))?.specialStatus).toBe('none')
  })
})

describe('BaseRecord hooks', () => {
  it('fills createdAt, updatedAt, deletedAt and rev on create', async () => {
    await db.waterLogs.add(waterLog('a'))
    expect(await db.waterLogs.get('a')).toMatchObject({ createdAt: T0, updatedAt: T0, deletedAt: null, rev: 1 })
  })

  it('bumps updatedAt and rev on update', async () => {
    await db.waterLogs.add(waterLog('a'))
    vi.setSystemTime(T0 + 5_000)
    await db.waterLogs.update('a', { amountMl: 300 })
    vi.setSystemTime(T0 + 9_000)
    await db.waterLogs.update('a', { amountMl: 350 })
    expect(await db.waterLogs.get('a')).toMatchObject({ amountMl: 350, createdAt: T0, updatedAt: T0 + 9_000, rev: 3 })
  })

  it('keeps existing values (backup restore must be byte-identical)', async () => {
    const restored = { ...waterLog('r'), createdAt: 1, updatedAt: 2, deletedAt: null, rev: 7 }
    await db.waterLogs.bulkAdd([restored])
    expect(await db.waterLogs.get('r')).toEqual(restored)
  })

  it('does not touch errorLog rows', async () => {
    await logError(db, { message: 'x' })
    const [row] = await db.errorLog.toArray()
    expect(row).toEqual({ seq: 1, at: T0, message: 'x' })
  })
})

describe('soft delete', () => {
  it('marks, hides and restores', async () => {
    await db.waterLogs.bulkAdd([waterLog('a'), waterLog('b')])
    await softDelete(db.waterLogs, 'a')
    const rows = await db.waterLogs.toArray()
    expect(rows).toHaveLength(2)
    expect(liveOnly(rows).map((r) => r.id)).toEqual(['b'])
    expect(isLive(await db.waterLogs.get('a'))).toBe(false)
    expect(isLive(undefined)).toBe(false)

    await restoreDeleted(db.waterLogs, 'a')
    expect(isLive(await db.waterLogs.get('a'))).toBe(true)
  })

  it('purges only rows deleted more than 30 days ago, across tables', async () => {
    await db.waterLogs.bulkAdd([waterLog('old'), waterLog('recent'), waterLog('live')])
    await db.tasks.add({ id: 't', title: 'x', status: 'open', priority: 0, tags: [], order: 0 })
    await softDelete(db.waterLogs, 'old', T0 - 31 * DAY)
    await softDelete(db.waterLogs, 'recent', T0 - 29 * DAY)
    await softDelete(db.tasks, 't', T0 - 30 * DAY)

    expect(await purgeSoftDeleted(db, T0)).toBe(2)
    expect((await db.waterLogs.toArray()).map((r) => r.id).sort()).toEqual(['live', 'recent'])
    expect(await db.tasks.count()).toBe(0)
  })

  it('runs the purge at most once a day', async () => {
    await db.waterLogs.add(waterLog('old'))
    await softDelete(db.waterLogs, 'old', T0 - 40 * DAY)
    expect(await runDailyPurge(db, T0)).toBe(1)
    expect(await runDailyPurge(db, T0 + DAY - 1)).toBeNull()
    expect(await runDailyPurge(db, T0 + DAY)).toBe(0)
    expect(await getMeta(db, 'lastPurgeAt')).toBe(T0 + DAY)
  })
})

describe('app meta', () => {
  it('creates and updates keys', async () => {
    expect(await getMeta(db, 'lastBackupAt')).toBeUndefined()
    await setMeta(db, 'lastBackupAt', 123)
    await setMeta(db, 'lastBackupAt', 456)
    expect(await getMeta(db, 'lastBackupAt')).toBe(456)
  })
})

describe('settings', () => {
  it('merges stored values over defaults, including nested groups', () => {
    const merged = mergeSettings({
      ...mergeSettings(undefined),
      // An older record that predates some nested fields
      caffeine: { halfLifeHours: 6 } as unknown as SettingsRecord['caffeine'],
    })
    expect(merged.caffeine).toEqual({ halfLifeHours: 6, dailyLimitMg: 400, cutoffHoursBeforeBed: 8.8 })
    expect(merged.reminderCategories.meds).toBe(true)
  })

  it('updates the singleton and recreates it if missing', async () => {
    await updateSettings(db, { hideNotificationContent: false })
    expect((await getSettings(db)).hideNotificationContent).toBe(false)
    await db.settings.clear()
    expect((await getSettings(db)).hideNotificationContent).toBe(true)
    await updateSettings(db, { dayStartMinutes: 300 })
    expect((await getSettings(db)).dayStartMinutes).toBe(300)
  })
})

describe('error log', () => {
  it(`keeps only the newest ${ERROR_LOG_LIMIT} rows`, async () => {
    for (let i = 0; i < ERROR_LOG_LIMIT + 5; i++) await logError(db, { message: `e${i}` })
    expect(await db.errorLog.count()).toBe(ERROR_LOG_LIMIT)
    const first = await db.errorLog.orderBy('seq').first()
    expect(first?.message).toBe('e5')
  })
})
