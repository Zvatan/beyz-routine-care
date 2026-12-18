import { describe, expect, it } from 'vitest'
import { clusterMarkers, hoursToMask } from './markers'

describe('clusterMarkers', () => {
  it('merges markers closer than the gap and keeps the first position', () => {
    const coffee = (minutes: number) => ({ minutes, kind: 'caffeine' as const })
    expect(clusterMarkers([coffee(9 * 60 + 10), coffee(9 * 60), coffee(14 * 60)])).toEqual([
      { minutes: 540, kind: 'caffeine', count: 2 },
      { minutes: 840, kind: 'caffeine', count: 1 },
    ])
    // A chain of close markers stays one cluster
    expect(clusterMarkers([coffee(600), coffee(620), coffee(640)])).toHaveLength(1)
    expect(clusterMarkers([coffee(600), coffee(625)])).toHaveLength(2)
  })

  it('treats 23:50 and 00:05 as neighbours', () => {
    const out = clusterMarkers([
      { minutes: 5, kind: 'caffeine' },
      { minutes: 720, kind: 'caffeine' },
      { minutes: 1430, kind: 'caffeine' },
    ])
    expect(out).toEqual([
      { minutes: 720, kind: 'caffeine', count: 1 },
      { minutes: 1430, kind: 'caffeine', count: 2 },
    ])
    expect(clusterMarkers([])).toEqual([])
  })
})

describe('hoursToMask', () => {
  it('sets one bit per hour, wrapping out-of-range values', () => {
    expect(hoursToMask([0, 1, 23])).toBe(1 | 2 | (1 << 23))
    expect(hoursToMask([24, -1])).toBe(1 | (1 << 23))
    expect(hoursToMask(new Set())).toBe(0)
  })
})
