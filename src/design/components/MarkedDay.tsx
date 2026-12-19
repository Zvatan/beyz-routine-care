import type { CSSProperties, ReactNode } from 'react'
import type { DayMark } from '../../core/modules/types'
import { cx } from '../cx'

const TONE: Record<NonNullable<DayMark['tone']>, string> = {
  period: 'bg-period font-semibold text-on-period',
  predicted: 'border-[1.5px] border-dashed border-rose-ink bg-rose-fill text-rose-ink',
  range: 'text-ink',
  fertile: 'border-[1.5px] border-dotted border-sky-ink bg-sky-fill text-sky-ink',
  late: 'border-[1.5px] border-dashed border-ink-3 text-ink',
}

/** The uncertain extension of a predicted period: a 25 % rose-ink hatch (DESIGN_SYSTEM §2.6), built from tokens. */
const HATCH: CSSProperties = {
  backgroundImage:
    'repeating-linear-gradient(135deg, color-mix(in oklch, var(--c-rose-ink) 25%, transparent) 0 1.5px, transparent 1.5px 5px)',
}

/**
 * A calendar day in the cycle colour language (DESIGN_SYSTEM §2.6): logged = filled, estimates = dashed or dotted edges
 * and hatching, so real and predicted days never differ by colour alone. The small sign below marks logged spotting
 * (dot) or the estimated ovulation (diamond).
 */
export function MarkedDay({
  mark,
  small = false,
  className,
  children,
}: {
  mark: Pick<DayMark, 'tone' | 'marker'>
  small?: boolean
  className?: string
  children?: ReactNode
}) {
  return (
    <span
      className={cx(
        'relative flex shrink-0 items-center justify-center rounded-full',
        small ? 'size-6' : 'size-11',
        mark.tone && TONE[mark.tone],
        className,
      )}
      style={mark.tone === 'range' ? HATCH : undefined}
    >
      {children}
      {mark.marker && (
        <span
          aria-hidden
          className={cx(
            'absolute size-1.5',
            small ? 'bottom-0.5' : 'bottom-1',
            mark.marker === 'spot' ? 'rounded-full bg-rose-ink' : 'rotate-45 bg-sky-ink',
            mark.tone === 'period' && 'bg-on-period',
          )}
        />
      )}
    </span>
  )
}
