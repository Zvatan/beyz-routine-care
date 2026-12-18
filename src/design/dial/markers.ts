import type { DialMarkerKind } from '../../core/modules/types'
import { MINUTES_PER_DAY } from './geometry'

export interface DialMarker {
  /** Clock minutes since midnight */
  minutes: number
  kind: DialMarkerKind
}

export interface MarkerCluster {
  /** Clock minutes of the first marker in the cluster (its drawing position) */
  minutes: number
  /** Kind drawn on the dial (the first one) */
  kind: DialMarkerKind
  count: number
}

/**
 * Markers closer than `gapMin` on the clock merge into one with a count badge (DESIGN_SYSTEM §6.2), so two coffees ten
 * minutes apart never draw on top of each other. A cluster can wrap past midnight.
 */
export function clusterMarkers(markers: readonly DialMarker[], gapMin = 25): MarkerCluster[] {
  const sorted = [...markers].sort((a, b) => a.minutes - b.minutes)
  const out: MarkerCluster[] = []
  let last = -Infinity
  for (const m of sorted) {
    const current = out.at(-1)
    if (current && m.minutes - last < gapMin) current.count += 1
    else out.push({ minutes: m.minutes, kind: m.kind, count: 1 })
    last = m.minutes
  }
  // 23:50 and 00:05 are neighbours on the clock face
  const first = out[0]
  const end = out.at(-1)
  if (out.length > 1 && first && end && first.minutes + MINUTES_PER_DAY - last < gapMin) {
    end.count += first.count
    out.shift()
  }
  return out
}

/** 24-bit mask of clock hours (bit h = hour h), so the memoised petals compare one number. */
export const hoursToMask = (hours: Iterable<number>) => {
  let mask = 0
  for (const h of hours) mask |= 1 << (((h % 24) + 24) % 24)
  return mask
}
