import { memo, type ReactNode } from 'react'
import { arcPath, isHourElapsed, minutesToDegrees, polar } from './geometry'

/** viewBox size; the SVG scales to min(312 px, screen width − 64 px) per DESIGN_SYSTEM §4.2 */
const D = 312
const C = D / 2
const R_TICKS = 0.44 * D
const R_TRACE = 0.44 * D
const R_HAND_IN = 0.22 * D
const R_HAND_OUT = 0.46 * D
const R_CENTER = 0.2 * D
const LABELS = new Set([0, 6, 12, 18])

interface RhythmDialProps {
  /** Clock minutes since midnight */
  minutes: number
  dayStartMinutes: number
  /** Accessible summary (DESIGN_SYSTEM §6.4) */
  label: string
  /** Centre content (Phase 1: water vessel; until then the time) */
  children?: ReactNode
}

/**
 * Hour marks: the part of the day already lived is drawn in ink-2, the rest stays light.
 * Labels replace the tick at 00 / 06 / 12 / 18. Memoised: only the hand changes every minute.
 */
const HourMarks = memo(function HourMarks({ elapsedKey, dayStartMinutes }: { elapsedKey: number; dayStartMinutes: number }) {
  return (
    <g>
      {Array.from({ length: 24 }, (_, h) => {
        const deg = h * 15
        const past = isHourElapsed(h, elapsedKey * 60, dayStartMinutes)
        if (LABELS.has(h)) {
          const p = polar(C, R_TICKS, deg)
          return (
            <text
              key={h}
              x={p.x}
              y={p.y}
              textAnchor="middle"
              dominantBaseline="central"
              className={past ? 'fill-ink-2' : 'fill-ink-3'}
              style={{ fontSize: 'var(--text-caption)', fontWeight: 600 }}
            >
              {String(h).padStart(2, '0')}
            </text>
          )
        }
        const a = polar(C, R_TICKS - 5, deg)
        const b = polar(C, R_TICKS + 5, deg)
        return (
          <line
            key={h}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            strokeWidth={past ? 2 : 1.5}
            strokeLinecap="round"
            className={past ? 'stroke-ink-2' : 'stroke-hairline'}
          />
        )
      })}
    </g>
  )
})

/** Ritim Kadranı — the app's one bold element (DESIGN_SYSTEM §6). Data layers arrive with their modules. */
export function RhythmDial({ minutes, dayStartMinutes, label, children }: RhythmDialProps) {
  const hand = minutesToDegrees(minutes)
  const inner = polar(C, R_HAND_IN, hand)
  const outer = polar(C, R_HAND_OUT, hand)
  return (
    <div className="relative mx-auto aspect-square w-[min(312px,calc(100vw-64px))]">
      <svg viewBox={`0 0 ${D} ${D}`} role="img" aria-label={label} className="absolute inset-0 size-full">
        <circle cx={C} cy={C} r={D / 2} className="fill-surface" />
        {/* Elapsed part of the day as a pastel trace behind the hour marks */}
        <path
          d={arcPath(C, R_TRACE, dayStartMinutes, minutes)}
          fill="none"
          strokeWidth={14}
          strokeLinecap="round"
          className="stroke-lavender-fill"
        />
        <HourMarks elapsedKey={Math.floor(minutes / 60)} dayStartMinutes={dayStartMinutes} />
        <circle cx={C} cy={C} r={R_CENTER} className="fill-bg" />
        <line
          x1={inner.x}
          y1={inner.y}
          x2={outer.x}
          y2={outer.y}
          strokeWidth={2}
          strokeLinecap="round"
          className="stroke-ink"
        />
        <circle cx={outer.x} cy={outer.y} r={3} className="fill-ink" />
      </svg>
      <div aria-hidden className="absolute inset-0 flex flex-col items-center justify-center">
        {children}
      </div>
    </div>
  )
}
