import type { ReactNode } from 'react'
import { cx } from '../cx'
import { bloomPath } from '../shapes'

const PATH = bloomPath(50, 50, 50, 8, 0.2)

interface BloomProps {
  /** Size and layout of the flower (e.g. `size-14`) */
  className?: string
  /** SVG fill class of the shape (e.g. `fill-accent`, `FAMILY.rose.fillShape`) */
  fillClass: string
  /** Extra classes for the shape only (e.g. a spin on press) */
  shapeClassName?: string
  children?: ReactNode
}

/**
 * The flower motif (DESIGN_SYSTEM §1, §5). Used in exactly five places: Gün Çiçeği, Quick Add,
 * the profile avatar, the selected calendar day and the empty-state badge.
 */
export function Bloom({ className, fillClass, shapeClassName, children }: BloomProps) {
  return (
    <span className={cx('relative inline-flex shrink-0 items-center justify-center', className)}>
      <svg viewBox="0 0 100 100" aria-hidden className={cx('absolute inset-0 size-full', fillClass, shapeClassName)}>
        <path d={PATH} />
      </svg>
      {children != null && <span className="relative flex items-center justify-center">{children}</span>}
    </span>
  )
}
