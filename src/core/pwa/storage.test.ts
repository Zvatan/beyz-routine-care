import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { openTestDb } from '../../test/db'
import type { AppDB } from '../db/db'
import { getMeta } from '../db/repo'
import { getStorageStatus, requestPersistenceOnce } from './storage'

let db: AppDB
beforeEach(async () => {
  db = await openTestDb()
})
afterEach(() => {
  db.close()
  vi.unstubAllGlobals()
})

const stubStorage = (storage: Partial<StorageManager> | undefined) => vi.stubGlobal('navigator', { storage })

describe('storage status', () => {
  it('reports usage, quota and persistence', async () => {
    stubStorage({ estimate: async () => ({ usage: 1200, quota: 9e9 }), persisted: async () => true })
    expect(await getStorageStatus()).toEqual({ usage: 1200, quota: 9e9, persisted: true })
  })

  it('degrades to unknown when the API is missing or fails', async () => {
    stubStorage(undefined)
    expect(await getStorageStatus()).toEqual({ usage: null, quota: null, persisted: null })
    stubStorage({ estimate: () => Promise.reject(new Error('x')), persisted: () => Promise.reject(new Error('x')) })
    expect(await getStorageStatus()).toEqual({ usage: null, quota: null, persisted: null })
  })
})

describe('requestPersistenceOnce', () => {
  it('asks and records the answer', async () => {
    const persist = vi.fn(async () => false)
    stubStorage({ persist })
    expect(await requestPersistenceOnce(db)).toBe(false)
    expect(await getMeta(db, 'persistGranted')).toBe(false)
  })

  it('does not ask again once granted', async () => {
    const persist = vi.fn(async () => true)
    stubStorage({ persist })
    await requestPersistenceOnce(db)
    await requestPersistenceOnce(db)
    expect(persist).toHaveBeenCalledOnce()
  })

  it('returns null when unsupported', async () => {
    stubStorage(undefined)
    expect(await requestPersistenceOnce(db)).toBeNull()
  })
})
