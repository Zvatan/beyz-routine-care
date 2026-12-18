/**
 * Caffeine (PRD M13 + X05). Every number is sourced (PRD §17):
 * - EFSA 2015 [R4]: up to 400 mg/day and 200 mg at once for healthy adults, 200 mg/day in pregnancy; 100 mg close to
 *   bedtime can affect sleep
 * - Half-life ≈ 5 h, individual range 1.5–9.5 h [R13]; the app offers 3–7 h
 * - Last coffee 8.8 h before bedtime (meta-analysis, ≈107 mg coffee) [R5]
 * - Drink library: USDA FoodData Central [R15a] and Hancı et al. 2013 for Turkish coffee [R15b]
 */
export const DAILY_LIMIT_MG = 400
export const SINGLE_DOSE_MG = 200
export const PREGNANCY_LIMIT_MG = 200
export const NEAR_BED_MG = 100
export const DEFAULT_HALF_LIFE_H = 5
export const HALF_LIFE_CHOICES_H = [3, 4, 5, 6, 7] as const
export const CUTOFF_HOURS_BEFORE_BED = 8.8

const HOUR = 3_600_000

export interface BuiltInDrink {
  /** Stable id, also the i18n key under `drinks.*` */
  id: 'turkishCoffee' | 'filterCoffee' | 'espresso' | 'milkCoffee' | 'blackTea' | 'greenTea' | 'cola' | 'energyDrink'
  defaultVolumeMl: number
  mgPerServing: number
  icon: 'coffee' | 'cup-soda' | 'leaf' | 'zap'
  sourceId: 'R15a' | 'R15b'
}

/** PRD M13 table (verified 18 Dec 2026). USDA values are per 100 g; 100 g ≈ 100 ml for drinks, rounded to whole mg. */
export const DRINK_LIBRARY: readonly BuiltInDrink[] = [
  { id: 'turkishCoffee', defaultVolumeMl: 65, mgPerServing: 56, icon: 'coffee', sourceId: 'R15b' }, // 858 mg/L
  { id: 'filterCoffee', defaultVolumeMl: 240, mgPerServing: 96, icon: 'coffee', sourceId: 'R15a' }, // FDC 171890: 40
  { id: 'espresso', defaultVolumeMl: 30, mgPerServing: 64, icon: 'coffee', sourceId: 'R15a' }, // FDC 171891: 212
  { id: 'milkCoffee', defaultVolumeMl: 240, mgPerServing: 64, icon: 'coffee', sourceId: 'R15a' }, // one espresso shot
  { id: 'blackTea', defaultVolumeMl: 100, mgPerServing: 20, icon: 'leaf', sourceId: 'R15a' }, // FDC 173227: 20
  { id: 'greenTea', defaultVolumeMl: 200, mgPerServing: 24, icon: 'leaf', sourceId: 'R15a' }, // FDC 171917: 12
  { id: 'cola', defaultVolumeMl: 330, mgPerServing: 30, icon: 'cup-soda', sourceId: 'R15a' }, // FDC 174852: 9
  { id: 'energyDrink', defaultVolumeMl: 250, mgPerServing: 75, icon: 'zap', sourceId: 'R15a' }, // FDC 171870: 30
]

export interface Dose {
  at: number
  mg: number
}

/** First-order elimination: remaining(t) = Σ dose × 0.5^((t − tᵢ)/T½), doses after t ignored (PRD X05). */
export function caffeineRemaining(doses: readonly Dose[], t: number, halfLifeHours: number = DEFAULT_HALF_LIFE_H): number {
  return doses.reduce((sum, d) => (d.at > t ? sum : sum + d.mg * 0.5 ** ((t - d.at) / (halfLifeHours * HOUR))), 0)
}

/** Points of the remaining-caffeine curve every `stepMin` minutes from `from` to `to` (inclusive). */
export function caffeineCurve(
  doses: readonly Dose[],
  from: number,
  to: number,
  stepMin = 30,
  halfLifeHours: number = DEFAULT_HALF_LIFE_H,
): { at: number; mg: number }[] {
  const out: { at: number; mg: number }[] = []
  const step = Math.max(1, stepMin) * 60_000
  for (let at = from; at <= to; at += step) out.push({ at, mg: caffeineRemaining(doses, at, halfLifeHours) })
  return out
}

/** Clock minute of the last-coffee time: bedtime − 8.8 h, wrapped to 0–1439 [R5]. */
export function cutoffMinutes(bedtimeMinutes: number, hoursBefore: number = CUTOFF_HOURS_BEFORE_BED): number {
  return (((Math.round(bedtimeMinutes - hoursBefore * 60) % 1440) + 1440) % 1440)
}

export const dayTotalMg = (doses: readonly Dose[]) => doses.reduce((sum, d) => sum + d.mg, 0)

/** Caffeine taken at or after the cutoff moment (the "late" metric for the sleep relation, PRD §8.1). */
export const lateMg = (doses: readonly Dose[], cutoffAt: number) =>
  doses.reduce((sum, d) => (d.at >= cutoffAt ? sum + d.mg : sum), 0)

export type CaffeineNote = 'singleDose' | 'dailyLimit'

/** Information notes for a day after a new dose (not warnings, not advice — PRD §14). */
export function caffeineNotes(dayDoses: readonly Dose[], newDoseMg: number, dailyLimitMg: number = DAILY_LIMIT_MG): CaffeineNote[] {
  const notes: CaffeineNote[] = []
  if (newDoseMg > SINGLE_DOSE_MG) notes.push('singleDose')
  if (dayTotalMg(dayDoses) > dailyLimitMg) notes.push('dailyLimit')
  return notes
}

/** mg for a serving multiplier (½, 1, 2 …), whole mg. */
export const servingMg = (mgPerServing: number, servings: number) => Math.round(mgPerServing * servings)
