import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import type { ColorFamily } from '../../core/db/types'
import { FAMILY } from '../family'
import { ICON_STROKE } from '../icon'
import { Bloom } from './Bloom'

interface EmptyStateProps {
  icon: LucideIcon
  family?: ColorFamily
  title?: string
  /** One sentence that says what to do (DESIGN_SYSTEM §10) */
  body: string
  action?: ReactNode
}

/** Flower badge in the family fill with a 40 px icon, one sentence, optional primary action (DESIGN_SYSTEM §7). */
export function EmptyState({ icon: Icon, family = 'lavender', title, body, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-4 px-6 py-10 text-center">
      <Bloom className="size-22" fillClass={FAMILY[family].fillShape}>
        <Icon aria-hidden size={40} strokeWidth={ICON_STROKE} className={FAMILY[family].inkText} />
      </Bloom>
      <div className="flex max-w-80 flex-col gap-1">
        {title && <h2 className="font-display text-title-3 text-ink">{title}</h2>}
        <p className="text-callout text-ink-2">{body}</p>
      </div>
      {action}
    </div>
  )
}
