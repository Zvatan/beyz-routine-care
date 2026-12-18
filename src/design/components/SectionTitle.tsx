import type { ReactNode } from 'react'
import { cx } from '../cx'

/** Section heading in the display face (DESIGN_SYSTEM §7). No eyebrow labels above it. */
export function SectionTitle({ id, className, children }: { id?: string; className?: string; children: ReactNode }) {
  return (
    <h2 id={id} className={cx('px-1 font-display text-title-3 text-ink', className)}>
      {children}
    </h2>
  )
}
