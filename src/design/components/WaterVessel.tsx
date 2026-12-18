import type { ReactNode } from 'react'
import { cx } from '../cx'

const clampLevel = (level: number) => Math.min(1, Math.max(0, level))

/**
 * Water level inside a circle (DESIGN_SYSTEM §6.1 centre): `sky-fill` vessel, `sky-ink` water (the level is a progress
 * indicator), level = goal share (at most full; above 100 % a "+" badge says so). The level moves with a spring
 * (transform transition); under reduced motion the duration tokens shrink to a short fade.
 */
export function VesselShape({
  cx: x,
  cy: y,
  r,
  level,
  clipId,
  trackClass = 'fill-sky-fill',
  rise = false,
}: {
  cx: number
  cy: number
  r: number
  level: number
  clipId: string
  /** Empty part of the vessel; use `fill-surface` on a sky-fill card so the vessel stays visible */
  trackClass?: string
  /** Rise from empty once, after the dial's first bloom (§6.3) */
  rise?: boolean
}) {
  const clamped = clampLevel(level)
  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <circle cx={x} cy={y} r={r} />
        </clipPath>
      </defs>
      <circle cx={x} cy={y} r={r} className={trackClass} />
      <g clipPath={`url(#${clipId})`}>
        <g
          className={cx('transition-transform duration-medium ease-spring', rise && 'water-rise')}
          style={{ transform: `translateY(${((1 - clamped) * 2 * r).toFixed(2)}px)`, ['--water-empty' as string]: `${(2 * r).toFixed(2)}px` }}
        >
          <rect x={x - r} y={y - r} width={2 * r} height={2 * r} className="fill-sky-ink" />
        </g>
      </g>
    </g>
  )
}

/**
 * Text laid over a vessel stays legible at every level: it is drawn twice, and the copy clipped to the water uses
 * `surface` (contrast ≥ 4.5 on `sky-ink`), the rest `ink` on `sky-fill`. The clip follows the level with the same
 * spring. `children(over)` renders one layer; give the over-water layer `surface` colours. Fills its box (the
 * vessel's square), so place it exactly over the circle.
 */
export function LiquidText({ level, rise = false, children }: { level: number; rise?: boolean; children: (over: boolean) => ReactNode }) {
  const top = `${((1 - clampLevel(level)) * 100).toFixed(1)}%`
  return (
    <span className="relative flex size-full flex-col items-center justify-center text-center">
      {children(false)}
      <span
        aria-hidden
        className={cx(
          'absolute inset-0 flex flex-col items-center justify-center text-center transition-[clip-path] duration-medium ease-spring',
          rise && 'water-rise-clip',
        )}
        style={{ clipPath: `inset(${top} 0 0 0)` }}
      >
        {children(true)}
      </span>
    </span>
  )
}

interface WaterVesselProps {
  level: number
  trackClass?: string
  /** Text in the middle (value + goal), rendered per layer — see LiquidText */
  children?: (over: boolean) => ReactNode
  className?: string
  id: string
}

export function WaterVessel({ level, children, className, id, trackClass }: WaterVesselProps) {
  return (
    <div className={cx('relative aspect-square', className)}>
      <svg viewBox="0 0 100 100" aria-hidden className="absolute inset-0 size-full">
        <VesselShape cx={50} cy={50} r={50} level={level} clipId={id} trackClass={trackClass} />
      </svg>
      {children && (
        <div className="absolute inset-0">
          <LiquidText level={level}>{children}</LiquidText>
        </div>
      )}
    </div>
  )
}
