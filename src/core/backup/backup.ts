import { Dexie } from 'dexie'
import type { AppDB } from '../db/db'
import { setMeta } from '../db/repo'
import { SCHEMA_V1, SCHEMA_VERSION, type TableName } from '../db/schema'
import { toDayKey } from '../time'
import {
  PBKDF2_ITERATIONS,
  decrypt,
  deriveKey,
  encrypt,
  fromBase64,
  gunzip,
  gzip,
  newIv,
  newSalt,
  toBase64,
} from './crypto'

export const BACKUP_FORMAT = 'beyz-routine-care-backup'
export const BACKUP_FORMAT_VERSION = 1
export const MIN_PASSWORD_LENGTH = 8

/** Tables that are never backed up (DATABASE §7): caches, diagnostics, transient reminder state. */
const NOT_BACKED_UP = new Set<TableName>(['errorLog', 'insightsCache', 'reminderStates'])

/** appMeta keys that travel with a backup; install-specific keys stay on the device. */
const BACKED_UP_META = new Set(['onboardingCompletedAt'])

/** Every table restored from a backup. `attachments` is included only when chosen. */
export const BACKUP_TABLES: TableName[] = (Object.keys(SCHEMA_V1) as TableName[]).filter((t) => !NOT_BACKED_UP.has(t))

/** Cleared on restore so nothing stale survives, but not written. */
const CLEARED_ON_RESTORE: TableName[] = ['insightsCache', 'reminderStates']

export type BackupErrorCode = 'invalidFile' | 'wrongPassword' | 'tooNew'

export class BackupError extends Error {
  readonly code: BackupErrorCode
  constructor(code: BackupErrorCode, options?: { cause?: unknown }) {
    super(code, options)
    this.name = 'BackupError'
    this.code = code
  }
}

/** The encrypted file (ARCHITECTURE §16). Record counts and all metadata live only inside the ciphertext. */
export interface BackupEnvelope {
  format: typeof BACKUP_FORMAT
  formatVersion: number
  appVersion: string
  schemaVersion: number
  createdAt: string
  kdf: { name: 'PBKDF2'; hash: 'SHA-256'; iterations: number; salt: string }
  cipher: { name: 'AES-GCM'; iv: string; tagLength: 128 }
  compression: 'gzip'
  payload: string
}

/** Decrypted content. */
export interface BackupPayload {
  appVersion: string
  schemaVersion: number
  /** epoch ms */
  createdAt: number
  includesAttachments: boolean
  counts: Record<string, number>
  tables: Record<string, unknown[]>
}

// ---------- Blob (de)serialisation for attachments ----------

interface SerializedBlob {
  __blob: string
  type: string
}

const isSerializedBlob = (v: unknown): v is SerializedBlob =>
  typeof v === 'object' && v !== null && '__blob' in v && typeof (v as SerializedBlob).__blob === 'string'

async function serializeRow(row: Record<string, unknown>): Promise<Record<string, unknown>> {
  const out: Record<string, unknown> = { ...row }
  for (const [k, v] of Object.entries(row)) {
    if (v instanceof Blob) out[k] = { __blob: toBase64(new Uint8Array(await v.arrayBuffer())), type: v.type }
  }
  return out
}

function deserializeRow(row: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...row }
  for (const [k, v] of Object.entries(row)) {
    if (isSerializedBlob(v)) out[k] = new Blob([fromBase64(v.__blob)], { type: v.type })
  }
  return out
}

// ---------- Snapshot ----------

/** Reads every backed-up table in one read transaction (consistent snapshot). */
export async function collectSnapshot(
  db: AppDB,
  options: { includeAttachments?: boolean; now?: number } = {},
): Promise<BackupPayload> {
  const includeAttachments = options.includeAttachments ?? false
  const names = BACKUP_TABLES.filter((t) => includeAttachments || t !== 'attachments')
  const tables: Record<string, unknown[]> = {}
  await db.transaction(
    'r',
    names.map((n) => db.table(n)),
    async () => {
      for (const name of names) {
        let rows = (await db.table(name).toArray()) as Record<string, unknown>[]
        if (name === 'appMeta') rows = rows.filter((r) => BACKED_UP_META.has(String(r.id)))
        tables[name] = rows
      }
    },
  )
  // Blob reads happen outside the IndexedDB transaction (awaiting non-IDB promises would commit it).
  if (tables.attachments) tables.attachments = await Promise.all(tables.attachments.map((r) => serializeRow(r as Record<string, unknown>)))
  const counts = Object.fromEntries(Object.entries(tables).map(([k, v]) => [k, v.length]))
  return {
    appVersion: __APP_VERSION__,
    schemaVersion: SCHEMA_VERSION,
    createdAt: options.now ?? Date.now(),
    includesAttachments: includeAttachments,
    counts,
    tables,
  }
}

// ---------- Envelope ----------

/** The header without the payload, serialised in a fixed key order — authenticated as AAD. */
function headerBytes(e: Omit<BackupEnvelope, 'payload'>): Uint8Array<ArrayBuffer> {
  const header = {
    format: e.format,
    formatVersion: e.formatVersion,
    appVersion: e.appVersion,
    schemaVersion: e.schemaVersion,
    createdAt: e.createdAt,
    kdf: { name: e.kdf.name, hash: e.kdf.hash, iterations: e.kdf.iterations, salt: e.kdf.salt },
    cipher: { name: e.cipher.name, iv: e.cipher.iv, tagLength: e.cipher.tagLength },
    compression: e.compression,
  }
  return new TextEncoder().encode(JSON.stringify(header))
}

/** "2026-12-17T20:15:00+03:00" */
export function toLocalIsoString(at: number): string {
  const d = new Date(at)
  const pad = (n: number) => String(Math.trunc(Math.abs(n))).padStart(2, '0')
  const offset = -d.getTimezoneOffset()
  const sign = offset >= 0 ? '+' : '-'
  return (
    `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` +
    `T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}` +
    `${sign}${pad(offset / 60)}:${pad(offset % 60)}`
  )
}

export async function encryptBackup(
  payload: BackupPayload,
  password: string,
  options: { iterations?: number } = {},
): Promise<BackupEnvelope> {
  const salt = newSalt()
  const iv = newIv()
  const iterations = options.iterations ?? PBKDF2_ITERATIONS
  const header: Omit<BackupEnvelope, 'payload'> = {
    format: BACKUP_FORMAT,
    formatVersion: BACKUP_FORMAT_VERSION,
    appVersion: payload.appVersion,
    schemaVersion: payload.schemaVersion,
    createdAt: toLocalIsoString(payload.createdAt),
    kdf: { name: 'PBKDF2', hash: 'SHA-256', iterations, salt: toBase64(salt) },
    cipher: { name: 'AES-GCM', iv: toBase64(iv), tagLength: 128 },
    compression: 'gzip',
  }
  const key = await deriveKey(password, salt, iterations)
  const compressed = await gzip(new TextEncoder().encode(JSON.stringify(payload)))
  const ciphertext = await encrypt(key, iv, compressed, headerBytes(header))
  return { ...header, payload: toBase64(ciphertext) }
}

/** Structural validation of an untrusted file. */
export function parseEnvelope(text: string): BackupEnvelope {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch (cause) {
    throw new BackupError('invalidFile', { cause })
  }
  const e = raw as Partial<BackupEnvelope> | null
  const ok =
    !!e &&
    e.format === BACKUP_FORMAT &&
    typeof e.formatVersion === 'number' &&
    typeof e.schemaVersion === 'number' &&
    typeof e.appVersion === 'string' &&
    typeof e.createdAt === 'string' &&
    e.kdf?.name === 'PBKDF2' &&
    e.kdf.hash === 'SHA-256' &&
    Number.isInteger(e.kdf.iterations) &&
    e.kdf.iterations > 0 &&
    e.kdf.iterations <= 10_000_000 &&
    typeof e.kdf.salt === 'string' &&
    e.cipher?.name === 'AES-GCM' &&
    typeof e.cipher.iv === 'string' &&
    e.cipher.tagLength === 128 &&
    e.compression === 'gzip' &&
    typeof e.payload === 'string'
  if (!ok) throw new BackupError('invalidFile')
  const envelope = e as BackupEnvelope
  if (envelope.formatVersion > BACKUP_FORMAT_VERSION || envelope.schemaVersion > SCHEMA_VERSION) {
    throw new BackupError('tooNew')
  }
  return envelope
}

export async function decryptBackup(envelope: BackupEnvelope, password: string): Promise<BackupPayload> {
  let plaintext: Uint8Array<ArrayBuffer>
  try {
    const key = await deriveKey(password, fromBase64(envelope.kdf.salt), envelope.kdf.iterations)
    plaintext = await decrypt(key, fromBase64(envelope.cipher.iv), fromBase64(envelope.payload), headerBytes(envelope))
  } catch (cause) {
    // AES-GCM cannot tell a wrong password from a corrupted file; the message covers both (DESIGN_SYSTEM §10).
    throw new BackupError('wrongPassword', { cause })
  }
  try {
    const payload = JSON.parse(new TextDecoder().decode(await gunzip(plaintext))) as BackupPayload
    if (typeof payload !== 'object' || payload === null || typeof payload.tables !== 'object') {
      throw new Error('payload shape')
    }
    return migrateBackup(payload)
  } catch (cause) {
    if (cause instanceof BackupError) throw cause
    throw new BackupError('invalidFile', { cause })
  }
}

/**
 * Brings an older backup up to the current schema (DATABASE §6). Pure; one step per schema version.
 * v1 is the first schema, so there are no steps yet.
 */
export function migrateBackup(payload: BackupPayload): BackupPayload {
  if (payload.schemaVersion > SCHEMA_VERSION) throw new BackupError('tooNew')
  const current = payload
  // Future: while (current.schemaVersion < SCHEMA_VERSION) current = STEPS[current.schemaVersion](current)
  return current
}

// ---------- Restore & delete ----------

/**
 * Replaces all user data with the backup in a single transaction (all or nothing).
 * Install-specific appMeta (installId, firstRunAt …) stays; only the backed-up keys are replaced.
 */
export async function restoreSnapshot(db: AppDB, payload: BackupPayload): Promise<void> {
  // Only known tables are written; anything else in a (migrated) backup is ignored.
  const writeNames = BACKUP_TABLES.filter((t) => t !== 'attachments' || payload.includesAttachments)
  const tables = [...new Set([...writeNames, ...CLEARED_ON_RESTORE])].map((n) => db.table(n))
  const attachments = (payload.tables.attachments ?? []).map((r) => deserializeRow(r as Record<string, unknown>))

  await db.transaction('rw', tables, async () => {
    for (const name of [...writeNames, ...CLEARED_ON_RESTORE]) {
      const table = db.table(name)
      if (name === 'appMeta') {
        await table.bulkDelete([...BACKED_UP_META])
      } else {
        await table.clear()
      }
      if (!writeNames.includes(name)) continue
      const rows = name === 'attachments' ? attachments : (payload.tables[name] ?? [])
      if (rows.length) await table.bulkAdd(rows)
    }
  })
}

/** Full export flow used by the UI: snapshot → encrypt → file. Records lastBackupAt on success. */
export async function createBackupFile(
  db: AppDB,
  password: string,
  options: { includeAttachments?: boolean; iterations?: number; now?: number } = {},
): Promise<File> {
  if (password.length < MIN_PASSWORD_LENGTH) throw new RangeError('password too short')
  const now = options.now ?? Date.now()
  const payload = await collectSnapshot(db, { includeAttachments: options.includeAttachments, now })
  const envelope = await encryptBackup(payload, password, { iterations: options.iterations })
  const file = new File([JSON.stringify(envelope)], backupFileName(now), { type: 'application/json' })
  await setMeta(db, 'lastBackupAt', now)
  return file
}

/** `beyz-care-yedek-2026-12-17.json` (calendar date, midnight boundary). */
export function backupFileName(at: number): string {
  return `beyz-care-yedek-${toDayKey(at, 0)}.json`
}

/** Small local UI conveniences (bloom day, recent quick actions…) that live outside IndexedDB. */
export const LOCAL_STORAGE_PREFIX = 'beyz:'

/** Deletes the database and local mirrors. The app shell cache stays (no user data in it). */
export async function deleteAllData(db: AppDB): Promise<void> {
  const name = db.name
  db.close()
  await Dexie.delete(name)
  try {
    const keys: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k?.startsWith(LOCAL_STORAGE_PREFIX)) keys.push(k)
    }
    for (const k of keys) localStorage.removeItem(k)
  } catch {
    // localStorage unavailable (tests / private mode): nothing to clear
  }
}
