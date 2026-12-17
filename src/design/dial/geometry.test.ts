import { describe, expect, it } from 'vitest'
import { arcPath, dayElapsed, isHourElapsed, minutesToDegrees, polar } from './geometry'

describe('dial geometry', () => {
  it('puts 00:00 at the top, 06:00 at the right, clockwise', () => {
    expect(minutesToDegrees(0)).toBe(0)
    expect(minutesToDegrees(360)).toBe(90)
    expect(minutesToDegrees(1440 + 60)).toBe(15)
    expect(minutesToDegrees(-60)).toBe(345)
    const right = polar(100, 50, 90)
    expect(right.x).toBeCloseTo(150)
    expect(right.y).toBeCloseTo(100)
    expect(polar(100, 50, 0).y).toBeCloseTo(50)
  })

  it('measures the elapsed day from the day start', () => {
    expect(dayElapsed(240, 240)).toBe(0)
    expect(dayElapsed(960, 240)).toBe(0.5)
    expect(dayElapsed(120, 240)).toBeCloseTo(22 / 24)
    expect(isHourElapsed(4, 600, 240)).toBe(true)
    expect(isHourElapsed(11, 600, 240)).toBe(false)
    expect(isHourElapsed(2, 600, 240)).toBe(false) // 02:00 belongs to the end of this day
  })

  it('draws large arcs only past 180°', () => {
    expect(arcPath(100, 50, 0, 600)).toContain(' 0 1 ')
    expect(arcPath(100, 50, 240, 1200)).toContain(' 1 1 ')
    expect(arcPath(100, 50, 1380, 60)).toContain(' 0 1 ') // wraps past midnight
  })
})
