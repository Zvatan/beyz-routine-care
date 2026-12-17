import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import type { ColorFamily } from '../../core/db/types'
import { cx } from '../cx'
import { FAMILY } from '../family'
import { ICON_STROKE } from '../icon'

interface EmptyStateProps {
  icon: LucideIcon
  family?: ColorFamily
  title?: string
  /** One sentence that says what to do (DESIGN_SYSTEM §10) */
  body: string
  action?: ReactNode
}

/** Family-fill circle with a 40 px icon, one sentence, optional primary action. */
export function EmptyState({ icon: Icon, family = 'lavender', title, body, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-4 px-6 py-10 text-center">
      <span aria-hidden className={cx('flex size-20 items-center justify-center rounded-full', FAMILY[family].fillBg)}>
        <Icon size={40} strokeWidth={ICON_STROKE} className={FAMILY[family].inkText} />
      </span>
      <div className="flex max-w-80 flex-col gap-1">
        {title && <h2 className="text-headline text-ink">{title}</h2>}
        <p className="text-callout text-ink-2">{body}</p>
      </div>
      {action}
    </div>
  )
}
