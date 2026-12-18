import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { openTestDb } from '../../test/db'
import type { AppDB } from '../db/db'
import { DEFAULT_SETTINGS } from '../db/defaults'
import type { ProfileRecord, SettingsRecord } from '../db/types'
import { parseDayKey } from '../time'
import { checkinReminders, completeCheckin, getCheckin, inCheckinWindow, passStep, resumeIndex, startCheckin } from './checkin'

const windows = { morningEnd: '12:00', eveningStart: '18:00' }
const day = parseDayKey('2026-12-18')
const settings = { ...DEFAULT_SETTINGS, createdAt: 0, updatedAt: 0, deletedAt: null, rev: 1 } as SettingsRecord

describe('inCheckinWindow', () => {
  it('follows the user day, not the calendar day', () => {
    expect(inCheckinWindow('morning', 8 * 60, 240, windows)).toBe(true)
    expect(inCheckinWindow('morning', 12 * 60, 240, windows)).toBe(false)
    expect(inCheckinWindow('morning', 3 * 60, 240, windows)).toBe(false) // 03:00 closes yesterday
    expect(inCheckinWindow('evening', 18 * 60, 240, windows)).toBe(true)
    expect(inCheckinWindow('evening', 2 * 60, 240, windows)).toBe(true)
    expect(inCheckinWindow('evening', 17 * 60, 240, windows)).toBe(false)
  })
})

describe('resumeIndex', () => {
  it('continues at the first step not passed', () => {
    expect(resumeIndex(['sleep', 'energy', 'mood'], ['sleep'])).toBe(1)
    expect(resumeIndex(['sleep', 'energy'], ['energy'])).toBe(0)
    expect(resumeIndex(['sleep'], ['sleep'])).toBeNull()
    expect(resumeIndex([], [])).toBeNull()
  })
})

describe('check-in records', () => {
  let db: AppDB
  beforeEach(async () => {
    db = await openTestDb()
  })
  afterEach(() => db.close())

  it('resumes the same record and remembers passed steps', async () => {
    const a = await startCheckin(db, 'morning', day, 1)
    await passStep(db, a.id, 'sleep')
    await passStep(db, a.id, 'sleep')
    const b = await startCheckin(db, 'morning', day, 2)
    expect(b.id).toBe(a.id)
    expect(b.passedSteps).toEqual(['sleep'])
    expect((await startCheckin(db, 'evening', day)).id).not.toBe(a.id)
  })

  it('offers reminders until the check-in is completed', async () => {
    const profile: ProfileRecord = { id: 'profile', personalGoals: [], specialStatus: 'none', usualSleep: { wake: '07:00', bedtime: '23:30' }, createdAt: 0, updatedAt: 0, deletedAt: null, rev: 1 }
    let r = await checkinReminders(db, day, settings, profile)
    expect(r.map((o) => [o.refId, new Date(o.scheduledAt).getHours(), new Date(o.scheduledAt).getMinutes()])).toEqual([
      ['checkin.morning', 7, 30],
      ['checkin.evening', 22, 0],
    ])
    // after 12:00 the morning reminder is gone
    expect((await checkinReminders(db, day, settings, profile, 13 * 60)).map((o) => o.refId)).toEqual(['checkin.evening'])
    const m = await startCheckin(db, 'morning', day)
    await completeCheckin(db, m.id)
    expect((await getCheckin(db, 'morning', day))?.completedAt).toBeDefined()
    r = await checkinReminders(db, day, settings, { ...profile, usualSleep: { wake: '07:00', bedtime: '19:00' } })
    // bedtime − 90 min would be 17:30, before the evening window: held at 18:00
    expect(r.map((o) => [o.refId, new Date(o.scheduledAt).getHours()])).toEqual([['checkin.evening', 18]])
  })
})
