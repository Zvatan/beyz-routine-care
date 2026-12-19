import { describe, expect, it } from 'vitest'
import type { AgendaItem } from '../../core/modules/types'
import { parseDayKey } from '../../core/time'
import { calendarDaySpan, dailyBands, dropBlock, itemsOfDay, placeBlocks, resizeBlock, snapMinutes } from './planner'

const day = calendarDaySpan(2026, 11, 19)
const at = (h: number, m = 0, d = 19) => new Date(2026, 11, d, h, m).getTime()
const block = (id: string, s: number, e: number) => ({ id, start: s, end: e })

describe('planner: placing blocks', () => {
  it('gives overlapping blocks side-by-side columns and lone blocks the full width', () => {
    const placed = placeBlocks(
      [block('a', at(9), at(10)), block('b', at(9, 30), at(11)), block('c', at(10, 15), at(10, 45)), block('d', at(14), at(15))],
      day,
    )
    const byId = Object.fromEntries(placed.map((p) => [p.item.id, p]))
    expect(byId.a).toMatchObject({ startMin: 540, endMin: 600, column: 0, columns: 2 })
    expect(byId.b).toMatchObject({ column: 1, columns: 2 })
    expect(byId.c).toMatchObject({ column: 0, columns: 2 }) // reuses the column freed by a
    expect(byId.d).toMatchObject({ column: 0, columns: 1 })
  })

  it('splits a block crossing midnight across both days (PRD M03 acceptance)', () => {
    const late = block('late', at(23), at(1, 0, 20))
    const [today] = placeBlocks([late], day)
    const [tomorrow] = placeBlocks([late], calendarDaySpan(2026, 11, 20))
    expect(today).toMatchObject({ startMin: 23 * 60, endMin: 24 * 60, cutStart: false, cutEnd: true })
    expect(tomorrow).toMatchObject({ startMin: 0, endMin: 60, cutStart: true, cutEnd: false })
  })

  it('skips blocks outside the day and draws very short ones at the minimum height', () => {
    expect(placeBlocks([block('x', at(9, 0, 18), at(10, 0, 18))], day)).toEqual([])
    expect(placeBlocks([block('y', at(8), at(8, 5))], day)[0]).toMatchObject({ startMin: 480, endMin: 495 })
  })
})

describe('planner: dropping and resizing', () => {
  it('snaps to 15 minutes within the day', () => {
    expect(snapMinutes(847)).toBe(840) // 14:07 → 14:00
    expect(snapMinutes(853)).toBe(855) // 14:13 → 14:15
    expect(snapMinutes(-20)).toBe(0)
    expect(snapMinutes(1500)).toBe(1440)
  })

  it('drops a task at 14:00 keeping its duration (PRD M03 acceptance)', () => {
    expect(dropBlock(day, 14 * 60 + 4, 45)).toEqual({ start: at(14), end: at(14, 45) })
  })

  it('moves a drop near midnight up so it ends by 24:00', () => {
    expect(dropBlock(day, 23 * 60 + 40, 60)).toEqual({ start: at(23), end: at(24) })
  })

  it('resizes from the bottom edge, at least one step long', () => {
    const b = { start: at(9), end: at(10) }
    expect(resizeBlock(b, day, 10 * 60 + 52)).toEqual({ start: at(9), end: at(10, 45) })
    expect(resizeBlock(b, day, 9 * 60 + 2)).toEqual({ start: at(9), end: at(9, 15) })
  })
})

describe('planner: shaded bands', () => {
  it('splits a window that wraps midnight', () => {
    expect(dailyBands(23 * 60 + 30, 7 * 60)).toEqual([
      { from: 0, to: 420 },
      { from: 1410, to: 1440 },
    ])
    expect(dailyBands(9 * 60, 17 * 60)).toEqual([{ from: 540, to: 1020 }])
    expect(dailyBands(0, 7 * 60)).toEqual([{ from: 0, to: 420 }])
    expect(dailyBands(600, 600)).toEqual([])
  })
})

describe('planner: items of a calendar day', () => {
  const item = (id: string, p: Partial<AgendaItem>): AgendaItem => ({ id, moduleId: 'tasks', dayKey: parseDayKey('2026-12-19'), title: id, kind: 'task', ...p })
  it('lists timed items of the day by time, then untimed ones; sleep and other days stay out', () => {
    const list = itemsOfDay(
      [
        item('late', { start: at(18), end: at(19) }),
        item('early', { start: at(7, 30), end: at(8) }),
        item('untimed', {}),
        item('night', { kind: 'sleep', start: at(0), end: at(7) }),
        item('yesterday', { start: at(20, 0, 18), end: at(21, 0, 18) }),
        item('other', { dayKey: parseDayKey('2026-12-20') }),
      ],
      parseDayKey('2026-12-19'),
    )
    expect(list.map((i) => i.id)).toEqual(['early', 'late', 'untimed'])
  })
})

