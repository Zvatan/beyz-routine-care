import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router'
import type { ColorFamily } from '../../core/db/types'
import { cx } from '../cx'
import { FAMILY } from '../family'
import { ICON_SIZE, ICON_STROKE } from '../icon'
import { Bloom } from './Bloom'

interface TileProps {
  to: string
  icon: LucideIcon
  family: ColorFamily
  title: string
  subtitle?: string
  /** Spans both grid columns (and lays out in a row) */
  wide?: boolean
}

/** Colour-blocked navigation tile (DESIGN_SYSTEM §7 "Profil kutucukları"): family fill, white flower badge, name, status. */
export function Tile({ to, icon: Icon, family, title, subtitle, wide = false }: TileProps) {
  return (
    <Link
      to={to}
      className={cx(
        'flex gap-3 rounded-lg p-4 transition-transform duration-base ease-spring active:scale-98',
        FAMILY[family].fillBg,
        wide ? 'col-span-2 items-center' : 'min-h-32 flex-col justify-between',
      )}
    >
      <Bloom className="size-11" fillClass="fill-surface">
        <Icon aria-hidden size={ICON_SIZE.m} strokeWidth={ICON_STROKE} className={FAMILY[family].inkText} />
      </Bloom>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-headline text-ink">{title}</span>
        {subtitle && <span className="text-footnote text-ink-2">{subtitle}</span>}
      </span>
    </Link>
  )
}
