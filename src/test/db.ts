import { createDb, type AppDB } from '../core/db/db'

/** A fresh, isolated database on fake-indexeddb. Close it in afterEach. */
export async function openTestDb(): Promise<AppDB> {
  const db = createDb(`test-${crypto.randomUUID()}`)
  await db.open()
  return db
}
