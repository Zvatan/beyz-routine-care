import type { Transition } from 'motion/react'

/** Motion tokens for JS animations — mirror of DESIGN_SYSTEM §8 / tokens.css. Seconds, as Motion expects. */
export const DURATION = { fast: 0.12, base: 0.2, medium: 0.32, slow: 0.5, reduced: 0.15 } as const

export const EASE = {
  standard: [0.2, 0, 0, 1],
  decelerate: [0, 0, 0, 1],
  accelerate: [0.3, 0, 1, 1],
} as const satisfies Record<string, [number, number, number, number]>

export const SPRING = {
  sheet: { type: 'spring', stiffness: 380, damping: 36 },
  press: { type: 'spring', stiffness: 600, damping: 30 },
  water: { type: 'spring', stiffness: 120, damping: 18 },
} as const satisfies Record<string, Transition>

export const FADE_REDUCED: Transition = { duration: DURATION.reduced, ease: EASE.standard }
