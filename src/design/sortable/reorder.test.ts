import { describe, expect, it } from 'vitest'
import { moveItem } from './reorder'

describe('moveItem', () => {
  const list = ['su', 'uyku', 'kafein', 'ruh'] as const

  it('moves forward and backward, shifting the rest', () => {
    expect(moveItem(list, 0, 2)).toEqual(['uyku', 'kafein', 'su', 'ruh'])
    expect(moveItem(list, 3, 0)).toEqual(['ruh', 'su', 'uyku', 'kafein'])
  })

  it('returns a copy and ignores no-ops and out-of-range indexes', () => {
    const same = moveItem(list, 1, 1)
    expect(same).toEqual(list)
    expect(same).not.toBe(list)
    expect(moveItem(list, -1, 2)).toEqual(list)
    expect(moveItem(list, 1, 9)).toEqual(list)
  })
})
