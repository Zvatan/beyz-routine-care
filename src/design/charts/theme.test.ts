import { describe, expect, it } from 'vitest'
import { niceTicks, scaleTicks, seriesColor, SERIES_ORDER, summarize, type ChartPoint } from './theme'

const point = (key: string, value: number | null): ChartPoint => ({ key, label: key, title: `title ${key}`, value })

describe('chart theme', () => {
  it('uses the family mid tone, ink-2 for neutral', () => {
    expect(seriesColor('sky')).toBe('var(--c-sky-mid)')
    expect(seriesColor('neutral')).toBe('var(--c-ink-2)')
    expect(new Set(SERIES_ORDER).size).toBe(6)
  })

  it('picks nice gridlines that cover the maximum with at most 3 lines and little waste', () => {
    expect(niceTicks(2100)).toEqual([0, 1000, 2000, 3000])
    expect(niceTicks(2400)).toEqual([0, 1000, 2000, 3000])
    expect(niceTicks(1500)).toEqual([0, 500, 1000, 1500])
    expect(niceTicks(100)).toEqual([0, 50, 100])
    expect(niceTicks(5)).toEqual([0, 2.5, 5])
    expect(niceTicks(0.7)).toEqual([0, 0.25, 0.5, 0.75])
    expect(niceTicks(480)).toEqual([0, 250, 500])
    expect(niceTicks(480, 1)).toEqual([0, 500])
    expect(niceTicks(0)).toEqual([0])
    expect(niceTicks(Number.NaN)).toEqual([0])
  })

  it('makes room for the goal, honours a fixed maximum and explicit ticks', () => {
    const data = [point('a', 900), point('b', null), point('c', 1400)]
    expect(scaleTicks(data)).toEqual([0, 500, 1000, 1500])
    expect(scaleTicks(data, { goal: 2100 })).toEqual([0, 1000, 2000, 3000])
    expect(scaleTicks(data, { max: 5 })).toEqual([0, 2.5, 5])
    expect(scaleTicks(data, { ticks: [1, 3, 5] })).toEqual([1, 3, 5])
    expect(scaleTicks([])).toEqual([0])
  })

  it('summarises recorded values only', () => {
    expect(summarize([point('a', null)])).toBeNull()
    expect(summarize([point('a', 1000), point('b', null), point('c', 2000)])).toEqual({
      count: 2,
      max: 2000,
      maxTitle: 'title c',
      average: 1500,
    })
  })
})
