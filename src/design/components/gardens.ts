import type { ColorFamily } from '../../core/db/types'

export type GardenColors = readonly [ColorFamily, ColorFamily, ColorFamily]

/** Each tab's own trio (DESIGN_SYSTEM §7): big, medium, small. */
export const GARDENS = {
  today: ['sun', 'rose', 'lavender'],
  calendar: ['sky', 'sun', 'rose'],
  insights: ['lavender', 'sage', 'sky'],
  profile: ['rose', 'sand', 'sage'],
} as const satisfies Record<string, GardenColors>
