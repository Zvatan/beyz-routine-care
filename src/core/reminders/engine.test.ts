import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { openTestDb } from '../../test/db'
import type { AppDB } from '../db/db'
import { DEFAULT_SETTINGS } from '../db/defaults'
import { classifyReminders, inQuietHours, reminderStates, setReminderState, SNOOZE_MS } from './engine'
import { occurrenceId, type ReminderOccurrence } from './types'

const at = (h: number, m = 0) => new Date(2026, 11, 18, h, m).getTime()
const occ = (refId: string, scheduledAt: number, category: ReminderOccurrence['category'] = 'water'): ReminderOccurrence => ({
  id: occurrenceId('water', refId, scheduledAt),
  moduleId: 'water',
  refId,
  scheduledAt,
  category,
  title: 'Su',
})
const settings = { reminderCategories: DEFAULT_SETTINGS.reminderCategories, quietHours: { start: '23:00', end: '07:00' } }

describe('inQuietHours', () => {
  it('handles ranges inside a day and across midnight', () => {
    expect(inQuietHours(23 * 60 + 30, { start: '23:00', end: '07:00' })).toBe(true)
    expect(inQuietHours(6 * 60 + 59, { start: '23:00', end: '07:00' })).toBe(true)
    expect(inQuietHours(7 * 60, { start: '23:00', end: '07:00' })).toBe(false)
    expect(inQuietHours(13 * 60, { start: '12:00', end: '14:00' })).toBe(true)
    expect(inQuietHours(13 * 60, { start: '00:00', end: '00:00' })).toBe(false)
  })
})

describe('classifyReminders', () => {
  it('shows the last 15 minutes as due, older as missed, the future as nothing', () => {
    const now = at(14, 10)
    const r = classifyReminders([occ('a', at(14)), occ('b', at(10)), occ('c', at(15))], new Map(), now, settings)
    expect(r.due.map((v) => v.occurrence.refId)).toEqual(['a'])
    expect(r.missed.map((v) => v.occurrence.refId)).toEqual(['b'])
  })

  it('keeps only the newest occurrence of a source', () => {
    const r = classifyReminders([occ('interval', at(10)), occ('interval', at(12)), occ('interval', at(14))], new Map(), at(14, 5), settings)
    expect(r.due.map((v) => v.at)).toEqual([at(14)])
    expect(r.missed).toEqual([])
  })

  it('respects answers, snoozes, categories and quiet hours', () => {
    const a = occ('a', at(14))
    const b = occ('b', at(14))
    const c = occ('c', at(14), 'checkins')
    const states = new Map([
      [a.id, { status: 'done' as const }],
      [b.id, { status: 'snoozed' as const, snoozeUntil: at(14, 15) }],
    ])
    const off = { ...settings, reminderCategories: { ...settings.reminderCategories, checkins: false } }
    expect(classifyReminders([a, b, c], states, at(14, 10), off)).toEqual({ due: [], missed: [] })
    // the snooze ends: due again
    expect(classifyReminders([b], states, at(14, 16), settings).due[0]?.at).toBe(at(14, 15))
    // quiet hours hold the banner back, then it becomes missed
    expect(classifyReminders([occ('n', at(23, 30))], new Map(), at(23, 35), settings).due).toEqual([])
    expect(classifyReminders([occ('n', at(23, 30))], new Map(), at(23, 50), settings).missed).toHaveLength(1)
  })
})

describe('setReminderState', () => {
  let db: AppDB
  beforeEach(async () => {
    db = await openTestDb()
  })
  afterEach(() => db.close())

  it('stores and updates the answer with a snooze end', async () => {
    const o = occ('a', at(14))
    await setReminderState(db, o, 'snoozed', at(14, 1))
    expect((await reminderStates(db, [o.id])).get(o.id)?.snoozeUntil).toBe(at(14, 1) + SNOOZE_MS)
    await setReminderState(db, o, 'done')
    const state = (await reminderStates(db, [o.id, 'missing'])).get(o.id)
    expect(state?.status).toBe('done')
    expect(state?.snoozeUntil).toBeUndefined()
  })
})
