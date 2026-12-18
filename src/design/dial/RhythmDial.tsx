import { Moon, Sun } from 'lucide-react'
import { memo, type CSSProperties, type ReactNode } from 'react'
import { cx } from '../cx'
import { petalPath } from '../shapes'
import { minutesToDegrees, polar } from './geometry'
import { isDaytime, petalColor, petalOrder, petalState } from './petals'

/** Geometry is drawn on a D-unit square with an 8-unit margin for the now marker (DESIGN_SYSTEM §6.1). */
const D = 312
const PAD = 8
const C = D / 2
const R_CENTER = 0.19 * D
const R_PETAL_IN = 0.215 * D
const R_PETAL_OUT = 0.4 * D
const R_LABEL = 0.465 * D
const MARKER_R = 11
const LABEL_HOURS = [0, 6, 12, 18] as const
/** A label closer than this to the now marker steps aside (degrees) */
const LABEL_CLEARANCE = 12

const PETAL = petalPath(R_PETAL_IN, R_PETAL_OUT, 2.5, 11.5)
const PETAL_NOW = petalPath(R_PETAL_IN, R_PETAL_OUT + 7, 2.5, 12.5)

interface RhythmDialProps {
  /** Clock minutes since midnight */
  minutes: number
  dayStartMinutes: number
  /** Accessible summary (DESIGN_SYSTEM §6.4) */
  label: string
  /** Play the once-a-day bloom (§6.3) */
  bloom?: boolean
  /** Centre content (Phase 1: water vessel; until then the time) */
  children?: ReactNode
}

/**
 * 24 petals, one per hour, in the sky colour of that hour. Hours behind are in full colour, the hour being lived
 * is a little longer, hours ahead rest faintly. Memoised on the hour: nothing here changes within an hour.
 */
const Petals = memo(function Petals({ hourStart, dayStartMinutes, bloom }: { hourStart: number; dayStartMinutes: number; bloom: boolean }) {
  return (
    <g>
      {Array.from({ length: 24 }, (_, h) => {
        const state = petalState(h, hourStart, dayStartMinutes)
        const style = { fill: petalColor(h), '--i': petalOrder(h, dayStartMinutes) } as CSSProperties
        return (
          <g key={h} transform={`rotate(${h * 15 + 7.5})`}>
            <path
              d={state === 'now' ? PETAL_NOW : PETAL}
              className={cx('petal', state === 'rest' && 'petal-rest', bloom && 'petal-bloom')}
              style={style}
            />
          </g>
        )
      })}
    </g>
  )
})

/** 00 / 06 / 12 / 18 between the petals, and the sun (or moon) at the exact minute. */
function NowAndLabels({ minutes }: { minutes: number }) {
  const deg = minutesToDegrees(minutes)
  const marker = polar(0, R_LABEL, deg)
  const day = isDaytime(minutes)
  const Icon = day ? Sun : Moon
  return (
    <>
      {LABEL_HOURS.map((h) => {
        const distance = Math.abs(((deg - h * 15 + 540) % 360) - 180)
        if (distance < LABEL_CLEARANCE) return null
        const p = polar(0, R_LABEL, h * 15)
        return (
          <text
            key={h}
            x={p.x}
            y={p.y}
            textAnchor="middle"
            dominantBaseline="central"
            className="fill-ink-3 font-rounded tabular"
            style={{ fontSize: 'var(--text-caption)', fontWeight: 600 }}
          >
            {String(h).padStart(2, '0')}
          </text>
        )
      })}
      <g transform={`translate(${marker.x.toFixed(2)} ${marker.y.toFixed(2)})`}>
        <circle r={MARKER_R} className={day ? 'fill-sun-pop' : 'fill-lavender-pop'} />
        <Icon x={-7} y={-7} size={14} strokeWidth={2.5} className="text-on-pop" />
      </g>
    </>
  )
}

/** Gün Çiçeği — the Ritim Kadranı's face and the app's signature (DESIGN_SYSTEM §6). Data layers arrive with modules. */
export function RhythmDial({ minutes, dayStartMinutes, label, bloom = false, children }: RhythmDialProps) {
  return (
    <div className="@container relative mx-auto aspect-square w-[min(312px,calc(100vw-48px))]">
      <svg viewBox={`${-PAD} ${-PAD} ${D + 2 * PAD} ${D + 2 * PAD}`} role="img" aria-label={label} className="absolute inset-0 size-full">
        <g transform={`translate(${C} ${C})`}>
          <Petals hourStart={Math.floor(minutes / 60) * 60} dayStartMinutes={dayStartMinutes} bloom={bloom} />
          {/* The daisy's heart */}
          <circle r={R_CENTER} className="fill-sun-fill" />
          <NowAndLabels minutes={minutes} />
        </g>
      </svg>
      <div aria-hidden className="absolute inset-0 flex flex-col items-center justify-center">
        {children}
      </div>
    </div>
  )
}
