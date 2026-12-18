import type { Gender, SpecialStatus, WaterGoalRecord } from '../../../core/db/types'
import { compareDayKeys, type DayKey } from '../../../core/time'

/**
 * Personal water goal (PRD M07). Every number here comes from a source listed in PRD §17:
 * - Base from beverages: EFSA 2010 adequate total water intake (women 2.0 L, men 2.5 L) minus ≈20 % from food [R1]
 * - Pregnancy +0.3 L/day, breastfeeding +0.7 L/day [R1]
 * - Exercise: 0.4–0.8 L per hour of logged exercise, 0.4 by default, 0.6 when intense (ACSM 2007 start range) [R3]
 */
export const WATER_BASE_ML = { female: 1600, male: 2000 } as const
/** "Other" / "not specified": the midpoint of the two EFSA values — the app says so. */
export const WATER_BASE_MIDPOINT_ML = (WATER_BASE_ML.female + WATER_BASE_ML.male) / 2
export const PREGNANCY_BONUS_ML = 300
export const BREASTFEEDING_BONUS_ML = 700
export const EXERCISE_ML_PER_HOUR = { normal: 400, intense: 600 } as const
export const GOAL_ROUNDING_ML = 50

export type WaterGoalPart = WaterGoalRecord['breakdown'][number]

export interface WaterGoalInput {
  gender?: Gender
  specialStatus?: SpecialStatus
  /** Logged exercise minutes for the day (Phase 4); 0 when unknown */
  exerciseMinutes?: number
  exerciseIntense?: boolean
}

export interface WaterGoalSuggestion {
  /** Rounded to 50 ml */
  recommendedMl: number
  breakdown: WaterGoalPart[]
  /** True when gender is other / not specified and the EFSA midpoint was used */
  usesMidpoint: boolean
}

export const roundGoal = (ml: number) => Math.round(ml / GOAL_ROUNDING_ML) * GOAL_ROUNDING_ML

export function computeWaterGoal(input: WaterGoalInput = {}): WaterGoalSuggestion {
  const usesMidpoint = input.gender !== 'female' && input.gender !== 'male'
  const base = input.gender === 'female' || input.gender === 'male' ? WATER_BASE_ML[input.gender] : WATER_BASE_MIDPOINT_ML
  const breakdown: WaterGoalPart[] = [{ kind: 'base', ml: base, sourceId: 'R1' }]

  if (input.specialStatus === 'pregnant') breakdown.push({ kind: 'pregnancy', ml: PREGNANCY_BONUS_ML, sourceId: 'R1' })
  if (input.specialStatus === 'breastfeeding') breakdown.push({ kind: 'breastfeeding', ml: BREASTFEEDING_BONUS_ML, sourceId: 'R1' })

  const minutes = Math.max(0, input.exerciseMinutes ?? 0)
  if (minutes > 0) {
    const perHour = input.exerciseIntense ? EXERCISE_ML_PER_HOUR.intense : EXERCISE_ML_PER_HOUR.normal
    breakdown.push({ kind: 'exercise', ml: Math.round((minutes / 60) * perHour), sourceId: 'R3' })
  }

  const total = breakdown.reduce((sum, part) => sum + part.ml, 0)
  return { recommendedMl: roundGoal(total), breakdown, usesMidpoint }
}

/**
 * Goal history (DATABASE §3.3): a day's goal is the latest record with `effectiveFrom ≤ dayKey`, so changing the goal
 * never rewrites the percentages of days already lived.
 */
export function goalForDay<T extends Pick<WaterGoalRecord, 'effectiveFrom' | 'goalMl'>>(goals: readonly T[], dayKey: DayKey): T | undefined {
  let best: T | undefined
  for (const g of goals) {
    if (compareDayKeys(g.effectiveFrom, dayKey) > 0) continue
    if (!best || compareDayKeys(g.effectiveFrom, best.effectiveFrom) >= 0) best = g
  }
  return best
}

/** 0…∞ (1 = goal reached). 0 when there is no goal. */
export const goalProgress = (totalMl: number, goalMl: number | undefined) => (goalMl && goalMl > 0 ? totalMl / goalMl : 0)

/** Sum of live amounts. */
export const totalMl = (logs: readonly { amountMl: number }[]) => logs.reduce((sum, l) => sum + l.amountMl, 0)
