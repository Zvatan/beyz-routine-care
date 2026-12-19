import { Moon, Plus, Sun } from 'lucide-react'
import { memo, useMemo, type CSSProperties, type ReactNode } from 'react'
import type { CycleBand, DialMarkerKind } from '../../core/modules/types'
import { VesselShape } from '../components/WaterVessel'
import { cx } from '../cx'
import { petalPath } from '../shapes'
import { arcPath, MINUTES_PER_DAY, minutesToDegrees, polar } from './geometry'
import { clusterMarkers, type DialMarker } from './markers'
import { isDaytime, petalColor, petalOrder, petalState } from './petals'

/** Geometry is drawn on a D-unit square with an 8-unit margin for the now marker (DESIGN_SYSTEM §6.1). */
const D = 312
const PAD = 8
const C = D / 2
const R_CENTER = 0.19 * D
const R_PETAL_IN = 0.215 * D
const R_PETAL_OUT = 0.4 * D
const R_MARK = 0.37 * D
/** The cycle band between the petals and the hour labels (§6.1) */
const R_CYCLE = 0.44 * D
const CYCLE_W = 3
const R_LABEL = 0.465 * D
const MARKER_R = 11
const LABEL_HOURS = [0, 6, 12, 18] as const
/** A label closer than this to the now marker steps aside (degrees) */
const LABEL_CLEARANCE = 12

const PETAL = petalPath(R_PETAL_IN, R_PETAL_OUT, 2.5, 11.5)
const PETAL_NOW = petalPath(R_PETAL_IN, R_PETAL_OUT + 7, 2.5, 12.5)
/** A slept hour: the petal closes to 60 % of its length (§6.1 "Uyku") */
const PETAL_SLEPT = petalPath(R_PETAL_IN, R_PETAL_IN + 0.6 * (R_PETAL_OUT - R_PETAL_IN), 2.5, 9)

interface RhythmDialProps {
  /** Clock minutes since midnight */
  minutes: number
  dayStartMinutes: number
  /** Accessible summary (DESIGN_SYSTEM §6.4) */
  label: string
  /** Play the once-a-day bloom (§6.3) */
  bloom?: boolean
  /** Hours slept as a bit mask (`hoursToMask`): their petals close */
  sleptMask?: number
  /** Events on the petals (caffeine; later meds, routines, timed tasks) */
  markers?: readonly DialMarker[]
  /** The outer cycle band (M09): progress, fertile window, predicted period; null when the module is off */
  cycle?: CycleBand | null
  /** Water share of the goal when the water module is on (the centre becomes a vessel); null keeps the daisy heart */
  waterLevel?: number | null
  /** Tap on the flower: the day's timeline (§6.2). Pointer-only; the list under the dial is the accessible equivalent. */
  onFlowerTap?: () => void
  /** Tap on a closed (slept) petal */
  onSleepTap?: () => void
  /** Centre content: the time, or the water amount and its button */
  children?: ReactNode
}

/**
 * 24 petals, one per hour, in the sky colour of that hour. Hours behind are in full colour, the hour being lived
 * is a little longer, hours ahead rest faintly, slept hours close. Memoised: nothing here changes within an hour.
 */
const Petals = memo(function Petals({
  hourStart,
  dayStartMinutes,
  bloom,
  sleptMask,
  onSleepTap,
}: {
  hourStart: number
  dayStartMinutes: number
  bloom: boolean
  sleptMask: number
  onSleepTap?: () => void
}) {
  return (
    <g>
      {Array.from({ length: 24 }, (_, h) => {
        const slept = (sleptMask & (1 << h)) !== 0
        const state = petalState(h, hourStart, dayStartMinutes)
        const style = { fill: slept ? 'var(--c-lavender-ink)' : petalColor(h), '--i': petalOrder(h, dayStartMinutes) } as CSSProperties
        return (
          <g
            key={h}
            transform={`rotate(${h * 15 + 7.5})`}
            onClick={
              slept && onSleepTap
                ? (e) => {
                    e.stopPropagation()
                    onSleepTap()
                  }
                : undefined
            }
          >
            <path
              d={slept ? PETAL_SLEPT : state === 'now' ? PETAL_NOW : PETAL}
              className={cx('petal', !slept && state === 'rest' && 'petal-rest', bloom && 'petal-bloom')}
              style={style}
            />
          </g>
        )
      })}
    </g>
  )
})

/** One event shape on a `surface` disc (§6.1 "Olay işaretleri"); ≥ 8 units, coloured with the family ink. */
function MarkerShape({ kind }: { kind: DialMarkerKind }) {
  switch (kind) {
    case 'caffeine':
      return <path d="M 0 -4.6 L 4.4 3.2 L -4.4 3.2 Z" className="fill-sand-ink" strokeLinejoin="round" />
    case 'med':
      return <circle r={3.6} className="fill-none stroke-sage-ink" strokeWidth={2} />
    case 'routine':
      return <rect x={-4} y={-4} width={8} height={8} rx={2.5} className="fill-sage-ink" />
    case 'task':
      return <rect x={-3.5} y={-3.5} width={7} height={7} rx={1} className="fill-ink" />
  }
}

const Markers = memo(function Markers({ markers }: { markers: readonly DialMarker[] }) {
  const clusters = useMemo(() => clusterMarkers(markers), [markers])
  return (
    <g>
      {clusters.map((m) => {
        const p = polar(0, R_MARK, minutesToDegrees(m.minutes))
        return (
          <g key={`${m.minutes}-${m.kind}`} transform={`translate(${p.x.toFixed(2)} ${p.y.toFixed(2)})`}>
            <circle r={8} className="fill-surface" />
            <MarkerShape kind={m.kind} />
            {m.count > 1 && (
              <g transform="translate(7.5 -7.5)">
                <circle r={6.5} className="fill-ink" />
                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="fill-surface font-rounded text-dial-badge font-bold tabular"
                >
                  {m.count}
                </text>
              </g>
            )}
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

/**
 * The cycle band (§6.1 "Döngü bandı"): not hours but the cycle — it fills from the top by cycle day ÷ estimated length
 * (rose-ink). The fertile window is dotted sky-ink and the predicted period dashed rose-ink, so estimates differ by line
 * style as well as colour; past the expected range the whole band turns dashed ink-3 (late).
 */
function CycleArc({ band }: { band: CycleBand }) {
  const span = (a: number, b: number) => arcPath(0, R_CYCLE, a * MINUTES_PER_DAY, Math.min(b, 0.9999) * MINUTES_PER_DAY)
  return (
    <g fill="none" strokeWidth={CYCLE_W} strokeLinecap="round">
      <circle r={R_CYCLE} className="stroke-rose-fill" />
      {band.progress > 0 && !band.late && <path d={span(0, band.progress)} className="stroke-rose-ink" />}
      {band.fertile && band.fertile[1] > band.fertile[0] && (
        <path d={span(band.fertile[0], band.fertile[1])} strokeDasharray="0.1 6" className="stroke-sky-ink" />
      )}
      {band.predicted && band.predicted[1] > band.predicted[0] && (
        <path d={span(band.predicted[0], band.predicted[1])} strokeDasharray="5 4" className="stroke-rose-ink" />
      )}
      {band.late && <circle r={R_CYCLE} strokeDasharray="5 4" className="stroke-ink-3" />}
    </g>
  )
}

const NO_MARKERS: readonly DialMarker[] = []

/** Gün Çiçeği — the Ritim Kadranı's face and the app's signature (DESIGN_SYSTEM §6). */
export function RhythmDial({
  minutes,
  dayStartMinutes,
  label,
  bloom = false,
  sleptMask = 0,
  markers = NO_MARKERS,
  cycle = null,
  waterLevel = null,
  onFlowerTap,
  onSleepTap,
  children,
}: RhythmDialProps) {
  return (
    <div className="@container relative mx-auto aspect-square w-[min(312px,calc(100vw-48px))]">
      <svg
        viewBox={`${-PAD} ${-PAD} ${D + 2 * PAD} ${D + 2 * PAD}`}
        role="img"
        aria-label={label}
        onClick={onFlowerTap}
        className={cx('absolute inset-0 size-full', onFlowerTap && 'cursor-pointer')}
      >
        <g transform={`translate(${C} ${C})`}>
          <Petals
            hourStart={Math.floor(minutes / 60) * 60}
            dayStartMinutes={dayStartMinutes}
            bloom={bloom}
            sleptMask={sleptMask}
            onSleepTap={onSleepTap}
          />
          {cycle && <CycleArc band={cycle} />}
          <Markers markers={markers} />
          {waterLevel === null ? (
            // The daisy's heart
            <circle r={R_CENTER} className="fill-sun-fill" />
          ) : (
            <>
              <VesselShape cx={0} cy={0} r={R_CENTER} level={waterLevel} clipId="dial-water" rise={bloom} />
              {waterLevel > 1 && (
                <g transform={`translate(${(R_CENTER * 0.72).toFixed(2)} ${(-R_CENTER * 0.72).toFixed(2)})`}>
                  <circle r={10} strokeWidth={2} className="fill-sky-ink stroke-surface" />
                  <Plus x={-7} y={-7} size={14} strokeWidth={3} className="text-surface" />
                </g>
              )}
            </>
          )}
          <NowAndLabels minutes={minutes} />
        </g>
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  )
}
