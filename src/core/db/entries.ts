import { toDayKey, tzOffsetMinutes } from '../time'
import type { AppDB } from './db'
import { getSettings } from './repo'
import type { EntrySource, TimedEntry } from './types'

/**
 * The shared time fields of a record made at `at` (DATABASE §1.3): offset and the day it belongs to under the user's
 * day start (03:30 with a 04:00 start → the previous day).
 */
export async function timedEntry(db: AppDB, at: number, source: EntrySource): Promise<TimedEntry> {
  const { dayStartMinutes } = await getSettings(db)
  return { at, tzOffset: tzOffsetMinutes(at), dayKey: toDayKey(at, dayStartMinutes), source }
}
