import { describe, expect, it } from 'vitest'
import { HOUR_ANCHORS, isDaytime, petalColor, petalOrder, petalState, sleptHours } from './petals'

describe('Gün Çiçeği petals', () => {
  it('anchors cover the whole day in order', () => {
    expect(HOUR_ANCHORS[0]?.[0]).toBe(0)
    expect(HOUR_ANCHORS[HOUR_ANCHORS.length - 1]?.[0]).toBe(24)
    for (let i = 1; i < HOUR_ANCHORS.length; i++) {
      expect(HOUR_ANCHORS[i]?.[0]).toBeGreaterThan(HOUR_ANCHORS[i - 1]?.[0] ?? Infinity)
    }
  })

  it('colours each hour with the sky colour of its middle', () => {
    // Inside a single-colour stretch: the plain token
    expect(petalColor(1)).toBe('var(--c-lavender-pop)')
    expect(petalColor(22)).toBe('var(--c-lavender-pop)')
    // 09:30 lies a quarter of the way from apricot (09) to sunflower (11)
    expect(petalColor(9)).toBe('color-mix(in oklch, var(--c-sand-pop) 75%, var(--c-sun-pop))')
    // 05:30: three quarters of the way from lilac (04) to pink (06)
    expect(petalColor(5)).toBe('color-mix(in oklch, var(--c-lavender-pop) 25%, var(--c-rose-pop))')
    // out-of-range hours wrap
    expect(petalColor(25)).toBe(petalColor(1))
    expect(petalColor(-1)).toBe(petalColor(23))
  })

  it('marks the hour being lived, the hours behind and the hours ahead', () => {
    const dayStart = 240 // 04:00
    const tenTwenty = 10 * 60 + 20
    expect(petalState(10, tenTwenty, dayStart)).toBe('now')
    expect(petalState(4, tenTwenty, dayStart)).toBe('past')
    expect(petalState(9, tenTwenty, dayStart)).toBe('past')
    expect(petalState(11, tenTwenty, dayStart)).toBe('rest')
    expect(petalState(2, tenTwenty, dayStart)).toBe('rest') // 02:00 closes this day
    // After midnight the evening hours are still part of the same day
    expect(petalState(23, 90, dayStart)).toBe('past')
    expect(petalState(1, 90, dayStart)).toBe('now')
  })

  it('blooms in the order of the user day', () => {
    expect(petalOrder(4, 240)).toBe(0)
    expect(petalOrder(5, 240)).toBe(1)
    expect(petalOrder(3, 240)).toBe(23)
    expect(petalOrder(0, 0)).toBe(0)
  })

  it('switches between sun and moon at 06:00 and 19:00', () => {
    expect(isDaytime(5 * 60 + 59)).toBe(false)
    expect(isDaytime(6 * 60)).toBe(true)
    expect(isDaytime(18 * 60 + 59)).toBe(true)
    expect(isDaytime(19 * 60)).toBe(false)
  })
})

describe('sleptHours', () => {
  const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m).getTime()
  it('closes the hours mostly slept, across midnight', () => {
    // 23:40 → 07:10: 23 has only 20 min, 07 has 10 min
    expect([...sleptHours([{ start: at(17, 23, 40), end: at(18, 7, 10) }])].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6])
    expect([...sleptHours([{ start: at(17, 22, 30), end: at(18, 6, 30) }])].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 22, 23])
    expect(sleptHours([{ start: at(18, 14, 0), end: at(18, 14, 20) }]).size).toBe(0)
    expect(sleptHours([])).toEqual(new Set())
  })
})
