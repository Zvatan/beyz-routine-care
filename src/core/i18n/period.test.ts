import { describe, expect, it } from 'vitest'
import { parseDayKey } from '../time'
import { buildPeriod } from './period'

// Intl puts thin / narrow no-break spaces around the range dash; compare with plain spaces
const SPACES = new RegExp(`[${String.fromCharCode(0x2009, 0x202f, 0xa0)}]`, 'g')
const plain = (s: string) => s.replace(SPACES, ' ')

describe('buildPeriod', () => {
  const day = parseDayKey('2026-12-18')

  it('labels a week by weekday and titles it as a date range', () => {
    const w = buildPeriod('week', day)
    expect(w.buckets.map((b) => b.label)).toEqual(['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'])
    expect(w.buckets[4]?.title).toBe('18 Aralık Cuma')
    expect(plain(w.title)).toBe('14 – 20 Aralık')
  })

  it('labels a month by day number and a year by month', () => {
    const m = buildPeriod('month', day)
    expect(m.title).toBe('Aralık 2026')
    expect(m.buckets[0]?.label).toBe('1')
    expect(m.buckets).toHaveLength(31)
    const y = buildPeriod('year', day)
    expect(y.title).toBe('2026')
    expect(y.buckets.map((b) => b.label).slice(0, 3)).toEqual(['Oca', 'Şub', 'Mar'])
    expect(y.buckets[0]?.title).toBe('Ocak 2026')
  })
})
