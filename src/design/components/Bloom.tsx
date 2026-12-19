import type { ReactNode } from 'react'
import { cx } from '../cx'
import { bloomPath } from '../shapes'

/** Badge: 8 shallow petals (Quick Add, avatar, badges). Blossom: 5 deep petals (the tab title garden). */
const PATHS = {
  badge: bloomPath(50, 50, 50, 8, 0.2),
  blossom: bloomPath(50, 50, 50, 5, 0.42),
} as const

interface BloomProps {
  /** Size and layout of the flower (e.g. `size-14`) */
  className?: string
  /** SVG fill class of the shape (e.g. `fill-accent`, `FAMILY.rose.fillShape`) */
  fillClass: string
  /** Extra classes for the shape only (e.g. a spin on press) */
  shapeClassName?: string
  shape?: keyof typeof PATHS
  children?: ReactNode
}

/**
 * The flower motif (DESIGN_SYSTEM §1, §5): Gün Çiçeği, Quick Add, the profile avatar, the selected calendar day,
 * the empty-state badge, the tab title garden and the icon badges of cards and tiles (2.1).
 */
export function Bloom({ className, fillClass, shapeClassName, shape = 'badge', children }: BloomProps) {
  return (
    <span className={cx('relative inline-flex shrink-0 items-center justify-center', className)}>
      <svg viewBox="0 0 100 100" aria-hidden className={cx('absolute inset-0 size-full', fillClass, shapeClassName)}>
        <path d={PATHS[shape]} />
      </svg>
      {children != null && <span className="relative flex items-center justify-center">{children}</span>}
    </span>
  )
}
