import { describe, expect, it } from 'vitest'
import { parseDayKey, type DayKey } from './dayKey'
import { bucketMean, periodRange, shiftPeriod } from './period'

const k = (s: string) => parseDayKey(s)

describe('periodRange', () => {
  it('cuts a week into its seven days from the week start', () => {
    const w = periodRange('week', k('2026-12-18'), 1)
    expect([w.from, w.to]).toEqual(['2026-12-14', '2026-12-20'])
    expect(w.buckets.map((b) => b.key)).toHaveLength(7)
    expect(periodRange('week', k('2026-12-18'), 0).from).toBe('2026-12-13')
  })

  it('covers whole calendar months, leap years included', () => {
    const feb = periodRange('month', k('2028-02-10'))
    expect([feb.from, feb.to, feb.buckets.length]).toEqual(['2028-02-01', '2028-02-29', 29])
    expect(periodRange('month', k('2026-12-31')).buckets.at(-1)?.key).toBe('2026-12-31')
  })

  it('cuts a year into twelve month buckets', () => {
    const y = periodRange('year', k('2026-06-15'))
    expect([y.from, y.to]).toEqual(['2026-01-01', '2026-12-31'])
    expect(y.buckets[1]).toEqual({ key: '2026-02', from: '2026-02-01', to: '2026-02-28' })
  })
})

describe('shiftPeriod', () => {
  it('steps by a week, a month or a year', () => {
    expect(shiftPeriod('week', k('2026-12-18'), -1)).toBe('2026-12-11')
    expect(shiftPeriod('month', k('2026-01-31'), 1)).toBe('2026-02-01')
    expect(shiftPeriod('month', k('2026-01-15'), -1)).toBe('2025-12-01')
    expect(shiftPeriod('year', k('2026-12-18'), 1)).toBe('2027-01-01')
  })
})

describe('bucketMean', () => {
  it('averages only the days with a value', () => {
    const daily = new Map<DayKey, number>([
      [k('2026-02-01'), 1000],
      [k('2026-02-03'), 2000],
    ])
    expect(bucketMean(daily, { key: 'feb', from: k('2026-02-01'), to: k('2026-02-28') })).toBe(1500)
    expect(bucketMean(daily, { key: 'd', from: k('2026-02-02'), to: k('2026-02-02') })).toBeNull()
    expect(bucketMean(daily, { key: 'd', from: k('2026-02-03'), to: k('2026-02-03') })).toBe(2000)
  })
})
