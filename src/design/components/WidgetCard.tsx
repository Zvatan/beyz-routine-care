import { ChevronRight, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { ColorFamily, WidgetSize } from '../../core/db/types'
import { cx } from '../cx'
import { FAMILY } from '../family'
import { ICON_SIZE, ICON_STROKE } from '../icon'

interface WidgetCardProps {
  family: ColorFamily
  icon: LucideIcon
  title: string
  /** The module screen the title row opens */
  to: string
  size: WidgetSize
  children: ReactNode
  className?: string
}

/**
 * Colour-blocked widget (DESIGN_SYSTEM §7 "Modül kartı / widget"): the family fill, a title row that opens the module,
 * and a body that may hold its own buttons (so the card itself is not a link — no nested interactive elements).
 */
export function WidgetCard({ family, icon: Icon, title, to, size, children, className }: WidgetCardProps) {
  return (
    <section
      aria-label={title}
      className={cx('flex h-full min-h-0 flex-col gap-2 overflow-hidden rounded-lg p-3.5', FAMILY[family].fillBg, className)}
    >
      <Link
        to={to}
        className="-m-1 flex min-h-11 items-center gap-2 rounded-md p-1 transition-opacity duration-fast active:opacity-60"
      >
        <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface">
          <Icon size={ICON_SIZE.s} strokeWidth={ICON_STROKE} className={FAMILY[family].inkText} />
        </span>
        <span className={cx('min-w-0 flex-1 truncate text-subhead font-semibold', FAMILY[family].inkText)}>{title}</span>
        {size !== 'S' && <ChevronRight aria-hidden size={ICON_SIZE.s} strokeWidth={ICON_STROKE} className={FAMILY[family].inkText} />}
      </Link>
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
    </section>
  )
}
