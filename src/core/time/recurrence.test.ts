import { describe, expect, it } from 'vitest'
import type { RecurrenceRule } from '../db/types'
import { parseDayKey } from './dayKey'
import { afterCompletionDue, dueAfterCompletion, nextOccurrence, occurrencesBetween, occursOn, pinnedMonthDay } from './recurrence'

const k = (s: string) => parseDayKey(s)
const rule = (r: Partial<RecurrenceRule> & Pick<RecurrenceRule, 'type'>): RecurrenceRule => ({ anchorDayKey: k('2026-01-01'), ...r })

describe('recurrence: calendar rules', () => {
  it('daily starts at the anchor and stops after until', () => {
    const r = rule({
      type: 'daily',
      anchorDayKey: k('2026-03-10'),
      until: k('2026-03-12'),
    })
    expect(occursOn(r, k('2026-03-09'))).toBe(false)
    expect(occurrencesBetween(r, k('2026-03-01'), k('2026-03-31'))).toEqual(['2026-03-10', '2026-03-11', '2026-03-12'])
    expect(nextOccurrence(r, k('2026-03-13'))).toBeNull()
  })

  it('weekdays use 0 = Sunday … 6 = Saturday', () => {
    // 2026-12-14 is a Monday
    const r = rule({ type: 'weekdays', days: [1, 3, 5] })
    expect(occurrencesBetween(r, k('2026-12-14'), k('2026-12-20'))).toEqual(['2026-12-14', '2026-12-16', '2026-12-18'])
    expect(nextOccurrence(r, k('2026-12-19'))).toBe('2026-12-21')
    expect(nextOccurrence(rule({ type: 'weekdays', days: [] }), k('2026-12-19'))).toBeNull()
  })

  it('day 31 lands on the last day of short months (PRD M04 acceptance)', () => {
    const r = rule({ type: 'monthDay', monthDay: 31 })
    expect(occurrencesBetween(r, k('2026-01-01'), k('2026-06-30'))).toEqual([
      '2026-01-31',
      '2026-02-28',
      '2026-03-31',
      '2026-04-30',
      '2026-05-31',
      '2026-06-30',
    ])
    expect(nextOccurrence(r, k('2028-02-01'))).toBe('2028-02-29') // leap year
    expect(pinnedMonthDay(30, 2026, 1)).toBe(28)
  })

  it('month day defaults to the anchor day', () => {
    const r = rule({ type: 'monthDay', anchorDayKey: k('2026-01-15') })
    expect(nextOccurrence(r, k('2026-02-16'))).toBe('2026-03-15')
  })

  it('yearly on 29 February falls on 28 February in common years', () => {
    const r = rule({ type: 'yearly', anchorDayKey: k('2024-02-29') })
    expect(occurrencesBetween(r, k('2025-01-01'), k('2028-12-31'))).toEqual(['2025-02-28', '2026-02-28', '2027-02-28', '2028-02-29'])
    expect(nextOccurrence(r, k('2026-03-01'))).toBe('2027-02-28')
  })

  it('every N days counts from the anchor', () => {
    const r = rule({ type: 'everyNDays', n: 3, anchorDayKey: k('2026-12-30') })
    expect(occurrencesBetween(r, k('2026-12-28'), k('2027-01-08'))).toEqual(['2026-12-30', '2027-01-02', '2027-01-05', '2027-01-08'])
    // A missing or invalid n behaves like every day
    expect(occursOn(rule({ type: 'everyNDays', n: 0 }), k('2026-01-02'))).toBe(true)
  })

  it('cyclic: X days on, Y days off (e.g. 21/7)', () => {
    const r = rule({
      type: 'cyclic',
      on: 21,
      off: 7,
      anchorDayKey: k('2026-01-01'),
    })
    expect(occursOn(r, k('2026-01-21'))).toBe(true) // day 21 of the cycle
    expect(occursOn(r, k('2026-01-22'))).toBe(false) // first day off
    expect(occursOn(r, k('2026-01-28'))).toBe(false)
    expect(occursOn(r, k('2026-01-29'))).toBe(true) // next cycle
    expect(nextOccurrence(r, k('2026-01-23'))).toBe('2026-01-29')
  })
})

describe('recurrence: after completion', () => {
  const r = rule({
    type: 'afterCompletion',
    n: 10,
    anchorDayKey: k('2026-12-01'),
  })

  it('is due on the anchor until the first completion, then completion + N', () => {
    expect(afterCompletionDue(r)).toBe('2026-12-01')
    expect(afterCompletionDue(r, k('2026-12-05'))).toBe('2026-12-15')
    expect(occursOn(r, k('2026-12-15'), k('2026-12-05'))).toBe(true)
    expect(occursOn(r, k('2026-12-11'), k('2026-12-05'))).toBe(false)
    expect(occurrencesBetween(r, k('2026-12-01'), k('2026-12-31'), k('2026-12-05'))).toEqual(['2026-12-15'])
  })

  it('a missed due day stays due (never jumps over today)', () => {
    expect(nextOccurrence(r, k('2026-12-20'), { lastDoneDayKey: k('2026-12-05') })).toBe('2026-12-20')
  })

  it('counts from the day it was actually done', () => {
    expect(dueAfterCompletion(r, k('2026-12-15'), k('2026-12-18'))).toBe('2026-12-28')
  })
})

describe('recurrence: completing an occurrence', () => {
  it('moves a daily task to tomorrow even when it was overdue (no pile-up)', () => {
    const r = rule({ type: 'daily' })
    expect(dueAfterCompletion(r, k('2026-12-16'), k('2026-12-19'))).toBe('2026-12-20')
    expect(dueAfterCompletion(r, k('2026-12-19'), k('2026-12-19'))).toBe('2026-12-20')
  })

  it('an early completion moves past the finished occurrence', () => {
    const r = rule({ type: 'weekdays', days: [5] }) // Fridays
    expect(dueAfterCompletion(r, k('2026-12-25'), k('2026-12-23'))).toBe('2027-01-01')
  })

  it('returns null when the rule has ended', () => {
    const r = rule({ type: 'monthDay', monthDay: 31, until: k('2027-01-31') })
    expect(dueAfterCompletion(r, k('2027-01-31'), k('2027-01-31'))).toBeNull()
  })

  it('monthly on the 31st completed in January moves to the end of February', () => {
    const r = rule({ type: 'monthDay', monthDay: 31 })
    expect(dueAfterCompletion(r, k('2027-01-31'), k('2027-01-31'))).toBe('2027-02-28')
  })
})
