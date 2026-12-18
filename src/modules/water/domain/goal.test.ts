import { describe, expect, it } from 'vitest'
import { parseDayKey } from '../../../core/time'
import { computeWaterGoal, goalForDay, goalProgress, roundGoal, totalMl } from './goal'

const kinds = (s: ReturnType<typeof computeWaterGoal>) => s.breakdown.map((b) => `${b.kind}:${b.ml}:${b.sourceId}`)

describe('computeWaterGoal (PRD M07)', () => {
  it('uses the EFSA beverage base per gender, the midpoint otherwise', () => {
    expect(computeWaterGoal({ gender: 'female' })).toEqual({
      recommendedMl: 1600,
      breakdown: [{ kind: 'base', ml: 1600, sourceId: 'R1' }],
      usesMidpoint: false,
    })
    expect(computeWaterGoal({ gender: 'male' }).recommendedMl).toBe(2000)
    for (const gender of ['other', 'unspecified', undefined] as const) {
      const s = computeWaterGoal({ gender })
      expect(s.recommendedMl).toBe(1800)
      expect(s.usesMidpoint).toBe(true)
    }
  })

  it('adds pregnancy and breastfeeding allowances', () => {
    expect(computeWaterGoal({ gender: 'female', specialStatus: 'pregnant' }).recommendedMl).toBe(1900)
    expect(computeWaterGoal({ gender: 'female', specialStatus: 'breastfeeding' }).recommendedMl).toBe(2300)
    expect(kinds(computeWaterGoal({ gender: 'female', specialStatus: 'breastfeeding' }))).toEqual([
      'base:1600:R1',
      'breastfeeding:700:R1',
    ])
    expect(computeWaterGoal({ gender: 'female', specialStatus: 'none' }).recommendedMl).toBe(1600)
  })

  it('adds exercise at 0.4 L/h, 0.6 L/h when intense, and rounds the total to 50 ml', () => {
    expect(kinds(computeWaterGoal({ gender: 'female', exerciseMinutes: 45 }))).toEqual(['base:1600:R1', 'exercise:300:R3'])
    expect(computeWaterGoal({ gender: 'female', exerciseMinutes: 45 }).recommendedMl).toBe(1900)
    expect(computeWaterGoal({ gender: 'male', exerciseMinutes: 30, exerciseIntense: true }).recommendedMl).toBe(2300)
    // 1600 + 0.4 × 50/60 L = 1933 ml → 1950
    expect(computeWaterGoal({ gender: 'female', exerciseMinutes: 50 }).recommendedMl).toBe(1950)
    expect(computeWaterGoal({ gender: 'female', exerciseMinutes: -10 }).breakdown).toHaveLength(1)
  })

  it('combines every allowance', () => {
    const s = computeWaterGoal({ gender: 'unspecified', specialStatus: 'pregnant', exerciseMinutes: 60, exerciseIntense: true })
    expect(kinds(s)).toEqual(['base:1800:R1', 'pregnancy:300:R1', 'exercise:600:R3'])
    expect(s.recommendedMl).toBe(2700)
  })

  it('rounds to the nearest 50 ml', () => {
    expect(roundGoal(1924)).toBe(1900)
    expect(roundGoal(1925)).toBe(1950)
  })
})

describe('goal history', () => {
  const goals = [
    { effectiveFrom: parseDayKey('2026-12-01'), goalMl: 1600 },
    { effectiveFrom: parseDayKey('2026-12-10'), goalMl: 2000 },
  ]

  it('takes the latest goal in effect on that day, so changing it never rewrites the past', () => {
    expect(goalForDay(goals, parseDayKey('2026-11-30'))).toBeUndefined()
    expect(goalForDay(goals, parseDayKey('2026-12-05'))?.goalMl).toBe(1600)
    expect(goalForDay(goals, parseDayKey('2026-12-10'))?.goalMl).toBe(2000)
    expect(goalForDay([...goals].reverse(), parseDayKey('2026-12-18'))?.goalMl).toBe(2000)
    // The 5 December percentage stays based on 1.6 L after the goal was raised
    expect(goalProgress(1200, goalForDay(goals, parseDayKey('2026-12-05'))?.goalMl)).toBe(0.75)
  })

  it('adds amounts and guards a missing goal', () => {
    expect(totalMl([{ amountMl: 250 }, { amountMl: 500 }])).toBe(750)
    expect(goalProgress(500, undefined)).toBe(0)
  })
})
