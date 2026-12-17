import type { AppDB } from '../db/db'
import { getMeta, setMeta } from '../db/repo'

export interface StorageStatus {
  usage: number | null
  quota: number | null
  persisted: boolean | null
}

export async function getStorageStatus(): Promise<StorageStatus> {
  const storage = navigator.storage as StorageManager | undefined
  const [estimate, persisted] = await Promise.all([
    storage?.estimate?.().catch(() => undefined),
    storage?.persisted?.().catch(() => null),
  ])
  return { usage: estimate?.usage ?? null, quota: estimate?.quota ?? null, persisted: persisted ?? null }
}

/**
 * Asks for persistent storage once and records the answer (appMeta.persistGranted).
 * iOS may still evict; regular encrypted backups are the real safety net (PRD §11).
 */
export async function requestPersistenceOnce(db: AppDB): Promise<boolean | null> {
  const known = await getMeta(db, 'persistGranted')
  if (known === true) return true
  const storage = navigator.storage as StorageManager | undefined
  if (!storage?.persist) return null
  const granted = await storage.persist().catch(() => false)
  await setMeta(db, 'persistGranted', granted)
  return granted
}
