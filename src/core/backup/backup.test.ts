import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { createDb, type AppDB } from '../db/db'
import { getMeta, setMeta, softDelete } from '../db/repo'
import { SCHEMA_VERSION } from '../db/schema'
import { parseDayKey } from '../time'
import {
  BACKUP_TABLES,
  BackupError,
  backupFileName,
  collectSnapshot,
  createBackupFile,
  decryptBackup,
  deleteAllData,
  encryptBackup,
  migrateBackup,
  parseEnvelope,
  restoreSnapshot,
  toLocalIsoString,
  type BackupPayload,
} from './backup'
import { fromBase64, gunzip, gzip, toBase64 } from './crypto'

const FAST = { iterations: 1_000 } // real exports use 600 000; one test below covers that
const day = parseDayKey('2026-12-17')
const T0 = new Date(2026, 11, 17, 20, 15).getTime()

async function seed(db: AppDB) {
  await db.waterLogs.bulkAdd([
    { id: 'w1', at: T0, tzOffset: 180, dayKey: day, source: 'dial', amountMl: 250 },
    { id: 'w2', at: T0 + 1, tzOffset: 180, dayKey: day, source: 'manual', amountMl: 500, note: 'Şişe — İçtim' },
  ])
  await softDelete(db.waterLogs, 'w2', T0 + 5)
  await db.tasks.add({ id: 't1', title: 'Çamaşır', status: 'open', priority: 1, tags: ['ev'], order: 0, dueDayKey: day })
  await db.moodEntries.add({ id: 'm1', at: T0, tzOffset: 180, dayKey: day, source: 'checkin', mood: 4, emotions: ['huzurlu'], contexts: [] })
  await db.modules.add({ id: 'water', enabled: true, enabledAt: T0, config: { a: 1 } })
  await db.settings.update('settings', { dayStartMinutes: 300 })
  await setMeta(db, 'onboardingCompletedAt', T0)
  await db.errorLog.add({ at: T0, message: 'not backed up' })
  await db.reminderStates.add({ id: 'water:x:1', moduleId: 'water', refId: 'x', scheduledAt: 1, status: 'shown' })
  await db.attachments.add({
    id: 'a1',
    ownerTable: 'meals',
    ownerId: 'meal1',
    blob: new Blob([new Uint8Array([1, 2, 3, 250])], { type: 'image/jpeg' }),
    mime: 'image/jpeg',
    width: 1,
    height: 1,
    sizeBytes: 4,
  })
}

async function dumpTables(db: AppDB, names: string[]) {
  const out: Record<string, unknown[]> = {}
  for (const n of names) out[n] = await db.table(n).toArray()
  return out
}

let db: AppDB
let name: string

beforeEach(async () => {
  name = `backup-${crypto.randomUUID()}`
  db = createDb(name)
  await db.open()
})

afterEach(() => {
  db.close()
})

describe('crypto helpers', () => {
  it('round-trips base64 and gzip', async () => {
    const bytes = new TextEncoder().encode('Günlük — ğüşiöç İ'.repeat(50))
    expect(fromBase64(toBase64(bytes))).toEqual(bytes)
    const zipped = await gzip(bytes)
    expect(zipped.length).toBeLessThan(bytes.length)
    expect(await gunzip(zipped)).toEqual(bytes)
  })
})

describe('snapshot', () => {
  it('includes user tables, excludes caches and install-specific meta', async () => {
    await seed(db)
    const snap = await collectSnapshot(db, { now: T0 })
    expect(snap.schemaVersion).toBe(SCHEMA_VERSION)
    expect(snap.counts.waterLogs).toBe(2) // soft-deleted rows travel too (undo window)
    expect(snap.tables.errorLog).toBeUndefined()
    expect(snap.tables.insightsCache).toBeUndefined()
    expect(snap.tables.reminderStates).toBeUndefined()
    expect(snap.tables.attachments).toBeUndefined()
    expect(snap.tables.appMeta).toEqual([expect.objectContaining({ id: 'onboardingCompletedAt', value: T0 })])
  })

  it('serialises attachment blobs when asked', async () => {
    await seed(db)
    const snap = await collectSnapshot(db, { includeAttachments: true })
    expect(snap.counts.attachments).toBe(1)
    expect(snap.tables.attachments?.[0]).toMatchObject({ blob: { __blob: toBase64(new Uint8Array([1, 2, 3, 250])), type: 'image/jpeg' } })
  })
})

describe('envelope', () => {
  it('matches the documented shape and hides counts', async () => {
    await seed(db)
    const env = await encryptBackup(await collectSnapshot(db, { now: T0 }), 'parola-1234', FAST)
    expect(env).toMatchObject({
      format: 'beyz-routine-care-backup',
      formatVersion: 1,
      schemaVersion: SCHEMA_VERSION,
      createdAt: '2026-12-17T20:15:00+03:00',
      kdf: { name: 'PBKDF2', hash: 'SHA-256', iterations: 1_000 },
      cipher: { name: 'AES-GCM', tagLength: 128 },
      compression: 'gzip',
    })
    expect(fromBase64(env.kdf.salt)).toHaveLength(16)
    expect(fromBase64(env.cipher.iv)).toHaveLength(12)
    const text = JSON.stringify(env)
    expect(text).not.toContain('waterLogs')
    expect(text).not.toContain('Çamaşır')
  })

  it('uses a fresh salt and IV every time', async () => {
    const snap = await collectSnapshot(db)
    const [a, b] = await Promise.all([encryptBackup(snap, 'parola-1234', FAST), encryptBackup(snap, 'parola-1234', FAST)])
    expect(a.kdf.salt).not.toBe(b.kdf.salt)
    expect(a.cipher.iv).not.toBe(b.cipher.iv)
  })

  it('rejects a wrong password', async () => {
    const env = await encryptBackup(await collectSnapshot(db), 'parola-1234', FAST)
    await expect(decryptBackup(env, 'yanlis-parola')).rejects.toMatchObject({ code: 'wrongPassword' })
  })

  it('rejects a tampered header (bound as AAD) or payload', async () => {
    const env = await encryptBackup(await collectSnapshot(db), 'parola-1234', FAST)
    await expect(decryptBackup({ ...env, appVersion: '9.9.9' }, 'parola-1234')).rejects.toMatchObject({ code: 'wrongPassword' })
    const bytes = fromBase64(env.payload)
    bytes[0] = (bytes[0] ?? 0) ^ 1
    await expect(decryptBackup({ ...env, payload: toBase64(bytes) }, 'parola-1234')).rejects.toBeInstanceOf(BackupError)
  })

  it('validates untrusted files', () => {
    expect(() => parseEnvelope('not json')).toThrow(expect.objectContaining({ code: 'invalidFile' }))
    expect(() => parseEnvelope('{"format":"other"}')).toThrow(expect.objectContaining({ code: 'invalidFile' }))
    expect(() => parseEnvelope('null')).toThrow(expect.objectContaining({ code: 'invalidFile' }))
  })

  it('refuses backups from a newer schema or format', async () => {
    const env = await encryptBackup(await collectSnapshot(db), 'parola-1234', FAST)
    expect(() => parseEnvelope(JSON.stringify({ ...env, schemaVersion: SCHEMA_VERSION + 1 }))).toThrow(
      expect.objectContaining({ code: 'tooNew' }),
    )
    expect(() => parseEnvelope(JSON.stringify({ ...env, formatVersion: 2 }))).toThrow(expect.objectContaining({ code: 'tooNew' }))
    expect(() => migrateBackup({ schemaVersion: SCHEMA_VERSION + 1 } as BackupPayload)).toThrow(BackupError)
  })
})

describe('backup → delete all → restore (PRD §12 acceptance)', () => {
  it('restores every table with identical row counts and content, with real 600 000 iterations', async () => {
    await seed(db)
    const before = await dumpTables(db, BACKUP_TABLES.filter((t) => t !== 'appMeta' && t !== 'attachments'))
    const file = await createBackupFile(db, 'çok-gizli-parola', { includeAttachments: true, now: T0 })
    expect(file.name).toBe('beyz-care-yedek-2026-12-17.json')
    expect(await getMeta(db, 'lastBackupAt')).toBe(T0)
    const text = await file.text()
    expect(JSON.parse(text).kdf.iterations).toBe(600_000)

    await deleteAllData(db)
    const fresh = createDb(name)
    await fresh.open()
    expect(await fresh.waterLogs.count()).toBe(0)
    expect((await fresh.settings.get('settings'))?.dayStartMinutes).toBe(240)

    const payload = await decryptBackup(parseEnvelope(text), 'çok-gizli-parola')
    expect(payload.counts.waterLogs).toBe(2)
    await restoreSnapshot(fresh, payload)

    expect(await dumpTables(fresh, Object.keys(before))).toEqual(before)
    expect(await getMeta(fresh, 'onboardingCompletedAt')).toBe(T0)
    expect(typeof (await getMeta(fresh, 'installId'))).toBe('string') // install-specific meta regenerated, not restored
    const blob = (await fresh.attachments.get('a1'))?.blob
    if (!blob) throw new Error('attachment missing after restore')
    expect(new Uint8Array(await blob.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3, 250]))
    expect(await fresh.errorLog.count()).toBe(0)
    fresh.close()
  }, 30_000)

  it('replaces existing data and clears stale reminder state', async () => {
    const payload = await collectSnapshot(db) // empty-ish backup
    await seed(db)
    await restoreSnapshot(db, payload)
    expect(await db.waterLogs.count()).toBe(0)
    expect(await db.reminderStates.count()).toBe(0)
    expect(await db.attachments.count()).toBe(1) // not part of this backup → left alone
    expect(await getMeta(db, 'onboardingCompletedAt')).toBeUndefined()
    expect(await getMeta(db, 'installId')).toBeDefined()
  })

  it('refuses short passwords', async () => {
    await expect(createBackupFile(db, 'kisa')).rejects.toThrow(RangeError)
  })
})

describe('helpers', () => {
  it('formats local ISO timestamps with offset', () => {
    expect(toLocalIsoString(T0)).toBe('2026-12-17T20:15:00+03:00')
  })

  it('names files by calendar date (midnight boundary)', () => {
    expect(backupFileName(new Date(2026, 11, 18, 1, 0).getTime())).toBe('beyz-care-yedek-2026-12-18.json')
  })

  it('clears local mirrors on delete all', async () => {
    const store = new Map<string, string>([
      ['beyz:bloomDay', '2026-12-18'],
      ['other', 'x'],
    ])
    const fake = {
      get length() {
        return store.size
      },
      key: (i: number) => [...store.keys()][i] ?? null,
      removeItem: (k: string) => void store.delete(k),
    }
    const g = globalThis as { localStorage?: unknown }
    const original = g.localStorage
    g.localStorage = fake
    try {
      await deleteAllData(db)
    } finally {
      g.localStorage = original
    }
    expect([...store.keys()]).toEqual(['other'])
  })
})
