import type { ReactNode } from 'react'
import type { ColorFamily } from '../../core/db/types'
import { cx } from '../cx'
import { FAMILY } from '../family'

// DESIGN_SYSTEM §7: sizes 32 / 56 / 96 / 160, stroke 3 / 6 / 10 / 14
const SIZES = { xs: [32, 3], s: [56, 6], m: [96, 10], l: [160, 14] } as const

interface ProgressRingProps {
  /** 0…1 (values above 1 draw a full ring) */
  value: number
  family: ColorFamily
  size?: keyof typeof SIZES
  /** Accessible description, e.g. "Su 1,2 / 2,1 litre" */
  label: string
  children?: ReactNode
}

/** Track in the family fill, arc in the family ink with a round cap (never Apple-style triple rings). */
export function ProgressRing({ value, family, size = 'm', label, children }: ProgressRingProps) {
  const [d, stroke] = SIZES[size]
  const r = (d - stroke) / 2
  const c = 2 * Math.PI * r
  const clamped = Math.min(1, Math.max(0, value))
  return (
    <div
      role="img"
      aria-label={label}
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: d, height: d }}
    >
      <svg width={d} height={d} viewBox={`0 0 ${d} ${d}`} aria-hidden className="absolute inset-0 -rotate-90">
        <circle cx={d / 2} cy={d / 2} r={r} fill="none" strokeWidth={stroke} className={FAMILY[family].fillStroke} />
        {clamped > 0 && (
          <circle
            cx={d / 2}
            cy={d / 2}
            r={r}
            fill="none"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - clamped)}
            className={cx(FAMILY[family].inkStroke, 'transition-[stroke-dashoffset] duration-slow ease-standard')}
          />
        )}
      </svg>
      {children && <div className="relative font-rounded tabular">{children}</div>}
    </div>
  )
}
