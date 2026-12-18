import { describe, expect, it } from 'vitest'
import {
  caffeineCurve,
  caffeineNotes,
  caffeineRemaining,
  cutoffMinutes,
  dayTotalMg,
  DRINK_LIBRARY,
  lateMg,
  servingMg,
} from './caffeine'

const at = (h: number, m = 0) => new Date(2026, 11, 18, h, m).getTime()

describe('caffeine curve (PRD M13 acceptance)', () => {
  const doses = [
    { at: at(8), mg: 95 },
    { at: at(14), mg: 75 },
  ]

  it('estimates ≈ 33 mg at 23:00 with a 5 h half-life', () => {
    // 75 × 0.5^1.8 + 95 × 0.5^3 ≈ 21.5 + 11.9
    expect(caffeineRemaining(doses, at(23), 5)).toBeCloseTo(33.4, 1)
  })

  it('ignores doses after the moment and scales with the half-life', () => {
    expect(caffeineRemaining(doses, at(7), 5)).toBe(0)
    expect(caffeineRemaining(doses, at(8), 5)).toBe(95)
    expect(caffeineRemaining(doses, at(13), 5)).toBeCloseTo(47.5, 5)
    expect(caffeineRemaining(doses, at(23), 3)).toBeLessThan(caffeineRemaining(doses, at(23), 7))
  })

  it('samples the curve at the given step', () => {
    const curve = caffeineCurve(doses, at(8), at(9), 30, 5)
    expect(curve.map((p) => p.at)).toEqual([at(8), at(8, 30), at(9)])
    expect(curve[0]?.mg).toBe(95)
    expect(caffeineCurve(doses, at(9), at(8))).toEqual([])
  })
})

describe('daily figures', () => {
  it('puts the last coffee 8.8 h before bedtime, wrapping midnight', () => {
    expect(cutoffMinutes(23 * 60)).toBe(14 * 60 + 12)
    expect(cutoffMinutes(6 * 60)).toBe(21 * 60 + 12) // night-shift bedtime
    expect(cutoffMinutes(23 * 60, 6)).toBe(17 * 60)
  })

  it('adds totals and late caffeine', () => {
    const doses = [
      { at: at(8), mg: 96 },
      { at: at(15), mg: 56 },
      { at: at(17), mg: 20 },
    ]
    expect(dayTotalMg(doses)).toBe(172)
    expect(lateMg(doses, at(14, 12))).toBe(76)
  })

  it('notes a large single dose and a day over the limit', () => {
    expect(caffeineNotes([{ at: 0, mg: 150 }], 150)).toEqual([])
    expect(caffeineNotes([{ at: 0, mg: 250 }], 250)).toEqual(['singleDose'])
    expect(caffeineNotes([{ at: 0, mg: 200 }, { at: 1, mg: 210 }], 210)).toEqual(['singleDose', 'dailyLimit'])
    expect(caffeineNotes([{ at: 0, mg: 150 }], 150, 120)).toEqual(['dailyLimit'])
  })

  it('ships the sourced drink library', () => {
    expect(DRINK_LIBRARY.find((d) => d.id === 'turkishCoffee')).toMatchObject({ defaultVolumeMl: 65, mgPerServing: 56 })
    expect(DRINK_LIBRARY.every((d) => d.sourceId.startsWith('R15'))).toBe(true)
    expect(new Set(DRINK_LIBRARY.map((d) => d.id)).size).toBe(DRINK_LIBRARY.length)
    expect(servingMg(64, 2)).toBe(128)
    expect(servingMg(56, 0.5)).toBe(28)
  })
})
