import type { AgendaItem } from '../../core/modules/types'
import { dayKeyToDate, type DayKey } from '../../core/time'

/**
 * Planner geometry (PRD M03): calendar-day spans, overlap columns, snapping. Pure functions; the day view draws them.
 * The grid is a calendar day (00:00–24:00), so a block crossing midnight is shown split across both days (acceptance).
 */

const MIN = 60_000

export interface Span {
  start: number
  end: number
}

export interface Placed<T> {
  item: T
  /** Minutes from the grid start, clipped to the grid */
  startMin: number
  endMin: number
  /** The block continues before the grid start / after its end (drawn with a flat edge) */
  cutStart: boolean
  cutEnd: boolean
  column: number
  columns: number
}

/** Local midnight to the next midnight of a calendar date given as y/m/d (DST-safe: built from wall-clock fields). */
export function calendarDaySpan(year: number, monthIndex: number, day: number): Span {
  return { start: new Date(year, monthIndex, day).getTime(), end: new Date(year, monthIndex, day + 1).getTime() }
}

/**
 * Lays blocks out on one grid: clips them to it, then gives overlapping blocks side-by-side columns (each cluster of
 * overlaps gets as many columns as it needs at most). Blocks shorter than `minMinutes` are drawn at that height.
 */
export function placeBlocks<T extends Span>(items: readonly T[], grid: Span, minMinutes = 15): Placed<T>[] {
  const visible = items
    .filter((i) => i.end > grid.start && i.start < grid.end)
    .map((item) => {
      const startMin = Math.max(0, Math.round((item.start - grid.start) / MIN))
      const rawEnd = Math.round((Math.min(item.end, grid.end) - grid.start) / MIN)
      return {
        item,
        startMin,
        endMin: Math.max(rawEnd, startMin + minMinutes),
        cutStart: item.start < grid.start,
        cutEnd: item.end > grid.end,
      }
    })
    .sort((a, b) => a.startMin - b.startMin || b.endMin - a.endMin)

  const out: Placed<T>[] = []
  let cluster: (typeof out)[number][] = []
  let clusterEnd = -1
  let columnEnds: number[] = []
  const flush = () => {
    const columns = Math.max(1, columnEnds.length)
    for (const p of cluster) p.columns = columns
    out.push(...cluster)
    cluster = []
    columnEnds = []
  }
  for (const v of visible) {
    if (v.startMin >= clusterEnd && cluster.length) flush()
    let column = columnEnds.findIndex((end) => end <= v.startMin)
    if (column < 0) {
      column = columnEnds.length
      columnEnds.push(v.endMin)
    } else columnEnds[column] = v.endMin
    cluster.push({ ...v, column, columns: 1 })
    clusterEnd = Math.max(clusterEnd, v.endMin)
  }
  if (cluster.length) flush()
  return out
}

/** Rounds minutes to the planner step (15 by default) and keeps them inside the day. */
export function snapMinutes(minutes: number, step = 15, max = 24 * 60): number {
  return Math.min(max, Math.max(0, Math.round(minutes / step) * step))
}

/** A dropped block: start snapped, duration kept, the end never past midnight (it is moved up instead). */
export function dropBlock(grid: Span, startMinutes: number, durationMin: number, step = 15): Span {
  const day = (grid.end - grid.start) / MIN
  const duration = Math.max(step, Math.round(durationMin / step) * step)
  const start = Math.min(snapMinutes(startMinutes, step, day), day - duration)
  return { start: grid.start + Math.max(0, start) * MIN, end: grid.start + (Math.max(0, start) + duration) * MIN }
}

/** A resized block: the end snapped, at least one step long. */
export function resizeBlock(block: Span, grid: Span, endMinutes: number, step = 15): Span {
  const startMin = Math.round((block.start - grid.start) / MIN)
  const day = (grid.end - grid.start) / MIN
  const end = Math.min(day, Math.max(startMin + step, snapMinutes(endMinutes, step, day)))
  return { start: block.start, end: grid.start + end * MIN }
}

/** Shaded bands of a usual window that may wrap midnight (sleep 23:30–07:00 → 00:00–07:00 and 23:30–24:00). */
export function dailyBands(startClock: number, endClock: number): { from: number; to: number }[] {
  if (startClock === endClock) return []
  return startClock < endClock
    ? [{ from: startClock, to: endClock }]
    : [
        { from: 0, to: endClock },
        { from: startClock, to: 24 * 60 },
      ].filter((b) => b.to > b.from)
}

/** The items of one calendar day: timed ones by time (sleep left out), then the untimed ones. */
export function itemsOfDay(items: readonly AgendaItem[], day: DayKey): AgendaItem[] {
  const d = dayKeyToDate(day)
  const span = calendarDaySpan(d.getFullYear(), d.getMonth(), d.getDate())
  const timed = items
    .filter((i) => i.kind !== 'sleep' && i.start !== undefined && i.start >= span.start && i.start < span.end)
    .sort((a, b) => (a.start ?? 0) - (b.start ?? 0))
  const untimed = items.filter((i) => i.start === undefined && i.dayKey === day)
  return [...timed, ...untimed]
}
