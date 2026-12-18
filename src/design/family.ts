import type { ColorFamily } from '../core/db/types'

interface FamilyClasses {
  fillBg: string
  inkText: string
  inkBg: string
  fillStroke: string
  inkStroke: string
  midText: string
  /** Pastel as an SVG fill (flower badges) */
  fillShape: string
  /** Bright decorative tone (petals, badges); text on it uses on-pop */
  popBg: string
  popFill: string
}

/**
 * Static class names per colour family (Tailwind only sees literal strings).
 * fill = surface/track, ink = text/icon/progress arc, mid = chart series, pop = decorative shape (DESIGN_SYSTEM §2.4).
 */
export const FAMILY: Record<ColorFamily, FamilyClasses> = {
  lavender: {
    fillBg: 'bg-lavender-fill',
    inkText: 'text-lavender-ink',
    inkBg: 'bg-lavender-ink',
    fillStroke: 'stroke-lavender-fill',
    inkStroke: 'stroke-lavender-ink',
    midText: 'text-lavender-mid',
    fillShape: 'fill-lavender-fill',
    popBg: 'bg-lavender-pop',
    popFill: 'fill-lavender-pop',
  },
  sage: {
    fillBg: 'bg-sage-fill',
    inkText: 'text-sage-ink',
    inkBg: 'bg-sage-ink',
    fillStroke: 'stroke-sage-fill',
    inkStroke: 'stroke-sage-ink',
    midText: 'text-sage-mid',
    fillShape: 'fill-sage-fill',
    popBg: 'bg-sage-pop',
    popFill: 'fill-sage-pop',
  },
  sky: {
    fillBg: 'bg-sky-fill',
    inkText: 'text-sky-ink',
    inkBg: 'bg-sky-ink',
    fillStroke: 'stroke-sky-fill',
    inkStroke: 'stroke-sky-ink',
    midText: 'text-sky-mid',
    fillShape: 'fill-sky-fill',
    popBg: 'bg-sky-pop',
    popFill: 'fill-sky-pop',
  },
  rose: {
    fillBg: 'bg-rose-fill',
    inkText: 'text-rose-ink',
    inkBg: 'bg-rose-ink',
    fillStroke: 'stroke-rose-fill',
    inkStroke: 'stroke-rose-ink',
    midText: 'text-rose-mid',
    fillShape: 'fill-rose-fill',
    popBg: 'bg-rose-pop',
    popFill: 'fill-rose-pop',
  },
  sand: {
    fillBg: 'bg-sand-fill',
    inkText: 'text-sand-ink',
    inkBg: 'bg-sand-ink',
    fillStroke: 'stroke-sand-fill',
    inkStroke: 'stroke-sand-ink',
    midText: 'text-sand-mid',
    fillShape: 'fill-sand-fill',
    popBg: 'bg-sand-pop',
    popFill: 'fill-sand-pop',
  },
  sun: {
    fillBg: 'bg-sun-fill',
    inkText: 'text-sun-ink',
    inkBg: 'bg-sun-ink',
    fillStroke: 'stroke-sun-fill',
    inkStroke: 'stroke-sun-ink',
    midText: 'text-sun-mid',
    fillShape: 'fill-sun-fill',
    popBg: 'bg-sun-pop',
    popFill: 'fill-sun-pop',
  },
  neutral: {
    fillBg: 'bg-surface-2',
    inkText: 'text-ink',
    inkBg: 'bg-ink',
    fillStroke: 'stroke-surface-2',
    inkStroke: 'stroke-ink',
    midText: 'text-ink-2',
    fillShape: 'fill-surface-2',
    popBg: 'bg-surface-2',
    popFill: 'fill-surface-2',
  },
}
