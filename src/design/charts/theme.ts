import type { ColorFamily } from '../../core/db/types'

/** One value on a time axis: a day, a week or a month. `value: null` = no record (drawn as a gap, never as 0). */
export interface ChartPoint {
  /** Stable key, e.g. a dayKey */
  key: string
  /** Short axis label ("Pzt", "18") */
  label: string
  /** Full label for the value card and the table ("18 Aralık Cuma") */
  title: string
  value: number | null
}

/**
 * Fixed series order (DESIGN_SYSTEM §2.4 rule 3). Validated with dataviz `validate_palette.js`:
 * adjacent colour-blind separation ΔE ≥ 10.3 (light) / 12.5 (dark). Series are never recoloured by rank.
 */
export const SERIES_ORDER = ['sky', 'sage', 'lavender', 'sand', 'rose', 'sun'] as const satisfies readonly ColorFamily[]

/** Series colour = the family's mid tone; the theme switches through the token. */
export const seriesColor = (family: ColorFamily) => (family === 'neutral' ? 'var(--c-ink-2)' : `var(--c-${family}-mid)`)

/** Fixed mark specs (DESIGN_SYSTEM §7 "Grafik kabı"). Colours are tokens, never raw values. */
export const CHART = {
  height: 180,
  /** Bars never fill their slot: ≤ 24 px, 4 px round data end, square at the baseline */
  barMaxSize: 24,
  barRadius: [4, 4, 0, 0] as [number, number, number, number],
  lineWidth: 2,
  /** Markers r ≥ 4 with a 2 px surface ring */
  dotRadius: 4,
  activeDotRadius: 6,
  ring: 2,
  grid: 'var(--c-hairline)',
  axisText: 'var(--c-ink-3)',
  surface: 'var(--c-surface)',
  goal: 'var(--c-ink-3)',
  barCursor: 'var(--c-surface-2)',
} as const

const clean = (n: number) => Number(n.toPrecision(12))

/**
 * Gridline values from 0 in "nice" steps (1, 2, 2.5 or 5 × 10ⁿ) covering `max` with at most `maxLines` lines above
 * the baseline (DESIGN_SYSTEM §7: ≤ 3). Of the 2- and 3-line options the one wasting the least space wins; on a tie,
 * more lines.
 */
export function niceTicks(max: number, maxLines = 3): number[] {
  if (!(max > 0) || maxLines < 1) return [0]
  let best: { top: number; step: number; lines: number } | undefined
  for (let lines = Math.min(2, maxLines); lines <= maxLines; lines++) {
    const magnitude = 10 ** Math.floor(Math.log10(max / lines))
    const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => clean(s * lines) >= max) ?? 10 * magnitude
    const top = clean(step * lines)
    if (!best || top < best.top || (top === best.top && lines > best.lines)) best = { top, step, lines }
  }
  const { step, lines } = best ?? { step: max, lines: 1 }
  return Array.from({ length: lines + 1 }, (_, i) => clean(i * step))
}

export interface ScaleOptions {
  /** A goal line must stay inside the scale */
  goal?: number
  /** Fixed top of the scale */
  max?: number
  /** Explicit gridlines, e.g. mood 1 / 3 / 5 */
  ticks?: readonly number[]
}

/** Gridlines of the value axis: explicit ticks, a fixed maximum, or the data and goal. */
export function scaleTicks(points: readonly ChartPoint[], options: ScaleOptions = {}): number[] {
  if (options.ticks?.length) return [...options.ticks]
  if (options.max !== undefined) return niceTicks(options.max)
  const top = Math.max(0, options.goal ?? 0, ...points.map((p) => p.value ?? 0))
  return niceTicks(top)
}

export interface ChartSummary {
  count: number
  max: number
  maxTitle: string
  average: number
}

/** Numbers for the screen-reader summary; null when there is nothing recorded. */
export function summarize(points: readonly ChartPoint[]): ChartSummary | null {
  const recorded = points.filter((p): p is ChartPoint & { value: number } => p.value !== null)
  const first = recorded[0]
  if (!first) return null
  const top = recorded.reduce((best, p) => (p.value > best.value ? p : best), first)
  const average = recorded.reduce((sum, p) => sum + p.value, 0) / recorded.length
  return { count: recorded.length, max: top.value, maxTitle: top.title, average }
}
