import { describe, expect, it } from 'vitest'
import { bloomPath, petalPath } from './shapes'

/** All x/y pairs of an M/L polyline path. */
function points(path: string): [number, number][] {
  const nums = path.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? []
  const out: [number, number][] = []
  for (let i = 0; i + 1 < nums.length; i += 2) out.push([nums[i] ?? 0, nums[i + 1] ?? 0])
  return out
}

describe('bloomPath', () => {
  it('waves between the petal tips and the dips, with a petal at the top', () => {
    const path = bloomPath(50, 50, 40, 8, 0.2)
    expect(path.startsWith('M 50.00 10.00')).toBe(true) // first point: tip at 12 o'clock
    expect(path.endsWith('Z')).toBe(true)
    const radii = points(path).map(([x, y]) => Math.hypot(x - 50, y - 50))
    expect(radii).toHaveLength(96)
    expect(Math.max(...radii)).toBeCloseTo(40, 1)
    expect(Math.min(...radii)).toBeCloseTo(32, 1) // 40 × (1 − 0.2)
  })
})

describe('petalPath', () => {
  it('starts at the narrow base and rounds off exactly at the outer radius', () => {
    const path = petalPath(64, 125, 2.5, 11.5)
    expect(path.startsWith('M -2.50 -64.00')).toBe(true)
    // Round tip: a half circle of the petal's half-width whose top touches r1 (125 − 11.5 = 113.5)
    expect(path).toContain('A 11.50 11.50 0 0 1 11.50 -113.50')
    expect(path.endsWith('Z')).toBe(true)
  })
})
