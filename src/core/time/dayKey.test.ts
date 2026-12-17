import { afterEach, describe, expect, it } from 'vitest'
import {
  addDays,
  compareDayKeys,
  dayKeyToDate,
  dayRange,
  diffDays,
  eachDayKey,
  formatClock,
  isDayKey,
  parseClock,
  parseDayKey,
  startOfWeek,
  toDayKey,
  toWeekKey,
  tzOffsetMinutes,
  weekday,
  type DayKey,
} from './dayKey'

// Local wall-clock instant in the test time zone (Europe/Istanbul).
const local = (y: number, mo: number, d: number, h = 0, mi = 0) => new Date(y, mo - 1, d, h, mi).getTime()
const k = (s: string) => parseDayKey(s)

describe('test environment', () => {
  it('runs in Europe/Istanbul (UTC+3, no DST)', () => {
    expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe('Europe/Istanbul')
    expect(new Date('2026-07-01T00:00:00Z').getTimezoneOffset()).toBe(-180)
  })
})

describe('toDayKey', () => {
  it('uses the 04:00 day start by default', () => {
    expect(toDayKey(local(2026, 12, 17, 3, 30))).toBe('2026-12-16')
    expect(toDayKey(local(2026, 12, 17, 3, 59))).toBe('2026-12-16')
    expect(toDayKey(local(2026, 12, 17, 4, 0))).toBe('2026-12-17')
    expect(toDayKey(local(2026, 12, 17, 23, 59))).toBe('2026-12-17')
  })

  it('assigns just after midnight to the previous day', () => {
    expect(toDayKey(local(2026, 12, 18, 0, 0))).toBe('2026-12-17')
    expect(toDayKey(local(2026, 12, 18, 0, 30))).toBe('2026-12-17')
  })

  it('uses local time where a UTC slice would be wrong', () => {
    // 02:30 local on the 18th is 23:30Z on the 17th.
    expect(toDayKey(local(2026, 12, 18, 2, 30), 0)).toBe('2026-12-18')
    expect(new Date(local(2026, 12, 18, 2, 30)).toISOString().slice(0, 10)).toBe('2026-12-17')
  })

  it('supports midnight and custom day starts', () => {
    expect(toDayKey(local(2026, 12, 18, 0, 0), 0)).toBe('2026-12-18')
    expect(toDayKey(local(2026, 12, 17, 5, 59), 360)).toBe('2026-12-16')
    expect(toDayKey(local(2026, 12, 17, 6, 0), 360)).toBe('2026-12-17')
  })

  it('rolls back across month and year boundaries', () => {
    expect(toDayKey(local(2027, 1, 1, 2, 0))).toBe('2026-12-31')
    expect(toDayKey(local(2026, 3, 1, 1, 0))).toBe('2026-02-28')
    expect(toDayKey(local(2028, 3, 1, 1, 0))).toBe('2028-02-29')
  })

  it('accepts Date objects', () => {
    expect(toDayKey(new Date(2026, 11, 17, 12))).toBe('2026-12-17')
  })

  it('rejects invalid input', () => {
    expect(() => toDayKey(Number.NaN)).toThrow(RangeError)
    expect(() => toDayKey(0, -1)).toThrow(RangeError)
    expect(() => toDayKey(0, 1440)).toThrow(RangeError)
    expect(() => toDayKey(0, 1.5)).toThrow(RangeError)
  })
})

describe('parseDayKey / isDayKey', () => {
  it('accepts real calendar dates', () => {
    expect(parseDayKey('2028-02-29')).toBe('2028-02-29')
    expect(isDayKey('2026-12-17')).toBe(true)
  })

  it('rejects malformed and impossible dates', () => {
    for (const bad of ['2026-2-1', '2026-02-30', '2027-02-29', '2026-13-01', '17.12.2026', '']) {
      expect(isDayKey(bad)).toBe(false)
    }
    expect(isDayKey(20261217)).toBe(false)
    expect(() => parseDayKey('x')).toThrow(RangeError)
  })
})

describe('day arithmetic', () => {
  it('adds days across months, years and leap days', () => {
    expect(addDays(k('2026-12-31'), 1)).toBe('2027-01-01')
    expect(addDays(k('2028-02-28'), 1)).toBe('2028-02-29')
    expect(addDays(k('2026-03-01'), -1)).toBe('2026-02-28')
    expect(addDays(k('2026-12-17'), 0)).toBe('2026-12-17')
  })

  it('diffs days', () => {
    expect(diffDays(k('2026-12-17'), k('2027-01-01'))).toBe(15)
    expect(diffDays(k('2027-01-01'), k('2026-12-17'))).toBe(-15)
    expect(diffDays(k('2028-02-01'), k('2028-03-01'))).toBe(29)
  })

  it('compares and enumerates', () => {
    expect(compareDayKeys(k('2026-12-17'), k('2026-12-18'))).toBe(-1)
    expect(compareDayKeys(k('2026-12-18'), k('2026-12-17'))).toBe(1)
    expect(compareDayKeys(k('2026-12-17'), k('2026-12-17'))).toBe(0)
    expect(eachDayKey(k('2026-12-30'), k('2027-01-02'))).toEqual([
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
    ])
    expect(eachDayKey(k('2026-12-30'), k('2026-12-29'))).toEqual([])
  })

  it('converts to local midnight', () => {
    const d = dayKeyToDate(k('2026-12-17'))
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()]).toEqual([2026, 11, 17, 0])
  })
})

describe('dayRange', () => {
  it('spans dayStart to next dayStart', () => {
    const r = dayRange(k('2026-12-17'))
    expect(r.start).toBe(local(2026, 12, 17, 4))
    expect(r.end).toBe(local(2026, 12, 18, 4))
    expect(r.end - r.start).toBe(86_400_000)
  })

  it('is consistent with toDayKey at both edges', () => {
    const r = dayRange(k('2026-12-17'))
    expect(toDayKey(r.start)).toBe('2026-12-17')
    expect(toDayKey(r.end - 1)).toBe('2026-12-17')
    expect(toDayKey(r.end)).toBe('2026-12-18')
  })

  it('supports midnight day start', () => {
    const r = dayRange(k('2026-12-17'), 0)
    expect(r.start).toBe(local(2026, 12, 17))
    expect(r.end).toBe(local(2026, 12, 18))
  })

  it('rejects an invalid day start', () => {
    expect(() => dayRange(k('2026-12-17'), 2000)).toThrow(RangeError)
  })
})

describe('weeks', () => {
  it('starts weeks on Monday by default', () => {
    // 2026-12-17 is a Thursday
    expect(weekday(k('2026-12-17'))).toBe(4)
    expect(startOfWeek(k('2026-12-17'))).toBe('2026-12-14')
    expect(startOfWeek(k('2026-12-14'))).toBe('2026-12-14')
    expect(startOfWeek(k('2026-12-20'))).toBe('2026-12-14')
    expect(startOfWeek(k('2026-12-17'), 0)).toBe('2026-12-13')
  })

  it('produces ISO week keys, including year boundaries', () => {
    expect(toWeekKey(k('2026-12-17'))).toBe('2026-W51')
    expect(toWeekKey(k('2027-01-01'))).toBe('2026-W53')
    expect(toWeekKey(k('2027-01-04'))).toBe('2027-W01')
    expect(toWeekKey(k('2024-12-30'))).toBe('2025-W01')
  })
})

describe('clock helpers', () => {
  it('parses and formats HH:mm', () => {
    expect(parseClock('00:00')).toBe(0)
    expect(parseClock('23:59')).toBe(1439)
    expect(formatClock(240)).toBe('04:00')
    expect(formatClock(1440 + 30)).toBe('00:30')
    expect(formatClock(-30)).toBe('23:30')
    expect(() => parseClock('24:00')).toThrow(RangeError)
    expect(() => parseClock('9:00')).toThrow(RangeError)
  })
})

describe('time zones', () => {
  const original = process.env.TZ
  afterEach(() => {
    process.env.TZ = original
  })

  it('stores the Türkiye offset as +180', () => {
    expect(tzOffsetMinutes(local(2026, 12, 17, 12))).toBe(180)
    expect(tzOffsetMinutes(new Date(local(2026, 6, 1, 12)))).toBe(180)
  })

  it('stays correct across a DST change when travelling (Europe/Berlin, 2027-03-28)', () => {
    process.env.TZ = 'Europe/Berlin'
    // Clocks jump 02:00 → 03:00 on the 28th; with a 04:00 day start that hour falls in the 27th's day.
    const r = dayRange('2027-03-27' as DayKey)
    expect(r.end - r.start).toBe(23 * 3_600_000)
    expect(toDayKey(r.start)).toBe('2027-03-27')
    expect(toDayKey(r.end - 1)).toBe('2027-03-27')
    expect(dayRange('2027-03-28' as DayKey).end - dayRange('2027-03-28' as DayKey).start).toBe(24 * 3_600_000)
    expect(addDays('2027-03-27' as DayKey, 2)).toBe('2027-03-29')
    expect(diffDays('2027-03-27' as DayKey, '2027-03-29' as DayKey)).toBe(2)
    expect(tzOffsetMinutes(new Date(2027, 0, 15))).toBe(60)
    expect(tzOffsetMinutes(new Date(2027, 6, 15))).toBe(120)
  })

  it('handles UTC (offset 0, not -0)', () => {
    process.env.TZ = 'UTC'
    expect(Object.is(tzOffsetMinutes(Date.UTC(2026, 0, 1)), 0)).toBe(true)
  })
})
