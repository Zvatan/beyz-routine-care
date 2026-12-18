import type { ColorFamily } from '../../core/db/types'
import { dayElapsed, isHourElapsed } from './geometry'

type PopFamily = Exclude<ColorFamily, 'neutral'>

/**
 * Sky colour of the day (DESIGN_SYSTEM §6.1): anchor hour → family pop tone. Night lilac, dawn pink, morning
 * apricot and sunflower, midday mint and sky blue, sunset pink, evening lilac. Must start at 0 and end at 24.
 */
export const HOUR_ANCHORS: readonly (readonly [hour: number, family: PopFamily])[] = [
  [0, 'lavender'],
  [4, 'lavender'],
  [6, 'rose'],
  [9, 'sand'],
  [11, 'sun'],
  [13, 'sage'],
  [15, 'sky'],
  [18, 'rose'],
  [21, 'lavender'],
  [24, 'lavender'],
]

const pop = (family: PopFamily) => `var(--c-${family}-pop)`

/**
 * CSS colour of the petal for `hour` (0–23), taken at the middle of the hour. Between two different anchors the
 * browser mixes the pop tokens in OKLCH, so no colour maths runs in JS and both themes stay token-driven.
 */
export function petalColor(hour: number): string {
  const t = (((hour % 24) + 24) % 24) + 0.5
  for (let i = 0; i < HOUR_ANCHORS.length - 1; i++) {
    const from = HOUR_ANCHORS[i]
    const to = HOUR_ANCHORS[i + 1]
    if (!from || !to || t < from[0] || t >= to[0]) continue
    if (from[1] === to[1]) return pop(from[1])
    const share = Math.round(((to[0] - t) / (to[0] - from[0])) * 100)
    return `color-mix(in oklch, ${pop(from[1])} ${share}%, ${pop(to[1])})`
  }
  return pop('lavender')
}

export type PetalState = 'past' | 'now' | 'rest'

/** The hour being lived blooms a little longer; hours behind are in full colour; hours ahead rest, faint. */
export function petalState(hour: number, clockMinutes: number, dayStartMinutes: number): PetalState {
  if (hour === Math.floor(clockMinutes / 60) % 24) return 'now'
  return isHourElapsed(hour, clockMinutes, dayStartMinutes) ? 'past' : 'rest'
}

/** Position of `hour` in the user's day (0 = the hour the day starts in) — the bloom order. */
export const petalOrder = (hour: number, dayStartMinutes: number) => Math.round(dayElapsed(hour * 60, dayStartMinutes) * 24)

/** Daytime is drawn with a sun, the rest with a moon (fixed 06:00–18:59; not a sunrise calculation). */
export const isDaytime = (clockMinutes: number) => {
  const h = Math.floor(clockMinutes / 60) % 24
  return h >= 6 && h < 19
}

const HOUR_MS = 3_600_000

/**
 * Clock hours (0–23) mostly slept — at least 30 minutes of that hour inside one of the intervals. These petals are
 * drawn closed (DESIGN_SYSTEM §6.1 "Uyku").
 */
export function sleptHours(intervals: readonly { start: number; end: number }[]): Set<number> {
  const minutes = new Map<number, number>()
  for (const { start, end } of intervals) {
    let t = start
    while (t < end) {
      const d = new Date(t)
      const nextHour = new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours() + 1).getTime()
      const slice = Math.min(end, nextHour) - t
      minutes.set(d.getHours(), (minutes.get(d.getHours()) ?? 0) + slice / 60_000)
      t = Math.min(end, nextHour)
      if (slice <= 0) t += HOUR_MS
    }
  }
  return new Set([...minutes].filter(([, m]) => m >= 30).map(([h]) => h))
}
