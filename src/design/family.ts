import type { ColorFamily } from '../core/db/types'

/**
 * Static class names per colour family (Tailwind only sees literal strings).
 * fill = surface/track, ink = text/icon/progress arc, mid = chart series (DESIGN_SYSTEM §2.4).
 */
export const FAMILY: Record<
  ColorFamily,
  { fillBg: string; inkText: string; inkBg: string; fillStroke: string; inkStroke: string; midText: string }
> = {
  lavender: {
    fillBg: 'bg-lavender-fill',
    inkText: 'text-lavender-ink',
    inkBg: 'bg-lavender-ink',
    fillStroke: 'stroke-lavender-fill',
    inkStroke: 'stroke-lavender-ink',
    midText: 'text-lavender-mid',
  },
  sage: {
    fillBg: 'bg-sage-fill',
    inkText: 'text-sage-ink',
    inkBg: 'bg-sage-ink',
    fillStroke: 'stroke-sage-fill',
    inkStroke: 'stroke-sage-ink',
    midText: 'text-sage-mid',
  },
  sky: {
    fillBg: 'bg-sky-fill',
    inkText: 'text-sky-ink',
    inkBg: 'bg-sky-ink',
    fillStroke: 'stroke-sky-fill',
    inkStroke: 'stroke-sky-ink',
    midText: 'text-sky-mid',
  },
  rose: {
    fillBg: 'bg-rose-fill',
    inkText: 'text-rose-ink',
    inkBg: 'bg-rose-ink',
    fillStroke: 'stroke-rose-fill',
    inkStroke: 'stroke-rose-ink',
    midText: 'text-rose-mid',
  },
  sand: {
    fillBg: 'bg-sand-fill',
    inkText: 'text-sand-ink',
    inkBg: 'bg-sand-ink',
    fillStroke: 'stroke-sand-fill',
    inkStroke: 'stroke-sand-ink',
    midText: 'text-sand-mid',
  },
  neutral: {
    fillBg: 'bg-surface-2',
    inkText: 'text-ink',
    inkBg: 'bg-ink',
    fillStroke: 'stroke-surface-2',
    inkStroke: 'stroke-ink',
    midText: 'text-ink-2',
  },
}
