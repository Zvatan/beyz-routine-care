import { ChevronRight, type LucideIcon } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import { Link } from 'react-router'
import type { ColorFamily } from '../../core/db/types'
import { cx } from '../cx'
import { FAMILY } from '../family'
import { ICON_SIZE, ICON_STROKE } from '../icon'
import { SectionTitle } from './SectionTitle'

/** Grouped list on a white card with a display-face section title (DESIGN_SYSTEM §7). */
export function ListGroup({ header, footer, children }: { header?: string; footer?: ReactNode; children: ReactNode }) {
  const id = useId()
  return (
    <section aria-labelledby={header ? id : undefined} className="flex flex-col gap-2">
      {header && <SectionTitle id={id}>{header}</SectionTitle>}
      <ul className="list-group overflow-hidden rounded-md bg-surface">{children}</ul>
      {footer && <div className="px-4 text-footnote text-ink-3">{footer}</div>}
    </section>
  )
}

interface ListRowBaseProps {
  title: string
  subtitle?: string
  icon?: LucideIcon
  family?: ColorFamily
  /** Right-side value text */
  value?: ReactNode
  destructive?: boolean
}

type ListRowProps = ListRowBaseProps &
  (
    | { to: string; onClick?: never; control?: never }
    | { onClick: () => void; to?: never; control?: never }
    /** A form control (Toggle) — the whole row becomes its label */
    | { control: ReactNode; to?: never; onClick?: never }
    | { to?: never; onClick?: never; control?: never }
  )

function Leading({ icon: Icon, family = 'neutral' }: { icon?: LucideIcon; family?: ColorFamily }) {
  if (!Icon) return null
  return (
    <span aria-hidden className={cx('flex size-8 shrink-0 items-center justify-center rounded-xs', FAMILY[family].fillBg)}>
      <Icon size={ICON_SIZE.m} strokeWidth={ICON_STROKE} className={FAMILY[family].inkText} />
    </span>
  )
}

export function ListRow(props: ListRowProps) {
  const { title, subtitle, icon, family, value, destructive } = props
  const interactive = 'to' in props && props.to ? 'link' : props.onClick ? 'button' : props.control ? 'label' : 'static'

  const body = (
    <>
      <Leading icon={icon} family={family} />
      <span className="list-row-body flex min-h-13 flex-1 items-center gap-3 self-stretch py-3 pe-4">
        <span className="flex min-w-0 flex-1 flex-col">
          <span className={cx('text-body', destructive ? 'text-danger' : 'text-ink')}>{title}</span>
          {subtitle && <span className="text-footnote text-ink-3">{subtitle}</span>}
        </span>
        {value != null && <span className="shrink-0 text-body text-ink-3">{value}</span>}
        {props.control}
        {interactive === 'link' && (
          <ChevronRight aria-hidden size={ICON_SIZE.m} strokeWidth={ICON_STROKE} className="shrink-0 text-ink-3" />
        )}
      </span>
    </>
  )

  const rowClass = cx(
    'flex w-full items-center gap-3 ps-4 text-start',
    interactive !== 'static' && 'transition-colors duration-fast active:bg-surface-2',
  )

  return (
    <li className="list-row">
      {interactive === 'link' && props.to ? (
        <Link to={props.to} className={rowClass}>
          {body}
        </Link>
      ) : interactive === 'button' ? (
        <button type="button" onClick={props.onClick} className={rowClass}>
          {body}
        </button>
      ) : interactive === 'label' ? (
        <label className={cx(rowClass, 'cursor-pointer')}>{body}</label>
      ) : (
        <div className={rowClass}>{body}</div>
      )}
    </li>
  )
}
