import { getISOWeek, getISOWeekYear } from 'date-fns'

/**
 * A calendar day in the user's own day model: `YYYY-MM-DD`, where the day begins at the user's
 * day-start time (default 04:00), not at midnight. Sorts lexicographically.
 *
 * Only {@link toDayKey} / {@link parseDayKey} produce values of this type — never
 * `toISOString().slice(0, 10)` (that is a UTC date and is wrong for most of the evening in Türkiye).
 */
export type DayKey = string & { readonly __brand: 'DayKey' }

/** ISO week key, e.g. `2026-W51`. */
export type WeekKey = string & { readonly __brand: 'WeekKey' }

/** Default day start: 04:00 → a 03:30 entry belongs to the previous day (ARCHITECTURE §9). */
export const DEFAULT_DAY_START_MINUTES = 240

const MINUTES_PER_DAY = 24 * 60
const DAY_KEY_RE = /^(\d{4})-(\d{2})-(\d{2})$/

const pad = (n: number, width = 2) => String(n).padStart(width, '0')

function formatLocalDate(d: Date): DayKey {
  return `${pad(d.getFullYear(), 4)}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` as DayKey
}

function assertDayStart(dayStartMinutes: number) {
  if (!Number.isInteger(dayStartMinutes) || dayStartMinutes < 0 || dayStartMinutes >= MINUTES_PER_DAY) {
    throw new RangeError(`dayStartMinutes must be an integer in [0, 1440): ${dayStartMinutes}`)
  }
}

/**
 * The day an instant belongs to, in local time, with the day starting at `dayStartMinutes` after midnight.
 * Uses wall-clock arithmetic so it stays correct across DST changes when travelling.
 */
export function toDayKey(at: number | Date, dayStartMinutes: number = DEFAULT_DAY_START_MINUTES): DayKey {
  assertDayStart(dayStartMinutes)
  const d = new Date(typeof at === 'number' ? at : at.getTime())
  if (Number.isNaN(d.getTime())) throw new RangeError('Invalid date')
  const minutesIntoDay = d.getHours() * 60 + d.getMinutes()
  if (minutesIntoDay < dayStartMinutes) {
    // Before day start → still "yesterday". setDate handles month/year rollover.
    d.setDate(d.getDate() - 1)
  }
  return formatLocalDate(d)
}

/** Validates a stored/serialised string as a DayKey (real calendar date). */
export function parseDayKey(value: string): DayKey {
  const m = DAY_KEY_RE.exec(value)
  if (!m) throw new RangeError(`Not a day key: ${value}`)
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const date = new Date(y, mo - 1, d)
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) {
    throw new RangeError(`Not a calendar date: ${value}`)
  }
  return value as DayKey
}

export function isDayKey(value: unknown): value is DayKey {
  if (typeof value !== 'string') return false
  try {
    parseDayKey(value)
    return true
  } catch {
    return false
  }
}

/** Local midnight (00:00) of the calendar date named by the key. */
export function dayKeyToDate(dayKey: DayKey): Date {
  const [y, m, d] = dayKey.split('-').map(Number) as [number, number, number]
  return new Date(y, m - 1, d)
}

export function addDays(dayKey: DayKey, days: number): DayKey {
  const d = dayKeyToDate(dayKey)
  d.setDate(d.getDate() + days)
  return formatLocalDate(d)
}

/** Whole days from `a` to `b` (positive when `b` is later). DST-safe. */
export function diffDays(a: DayKey, b: DayKey): number {
  const da = dayKeyToDate(a)
  const db = dayKeyToDate(b)
  return Math.round(
    (Date.UTC(db.getFullYear(), db.getMonth(), db.getDate()) - Date.UTC(da.getFullYear(), da.getMonth(), da.getDate())) /
      86_400_000,
  )
}

export function compareDayKeys(a: DayKey, b: DayKey): number {
  return a < b ? -1 : a > b ? 1 : 0
}

export interface DayRange {
  /** Inclusive start, epoch ms */
  start: number
  /** Exclusive end, epoch ms (= next day's start) */
  end: number
}

/** The instants that belong to a day: [dayKey + dayStart, nextDay + dayStart). */
export function dayRange(dayKey: DayKey, dayStartMinutes: number = DEFAULT_DAY_START_MINUTES): DayRange {
  assertDayStart(dayStartMinutes)
  const start = dayKeyToDate(dayKey)
  start.setHours(0, dayStartMinutes, 0, 0)
  const end = dayKeyToDate(addDays(dayKey, 1))
  end.setHours(0, dayStartMinutes, 0, 0)
  return { start: start.getTime(), end: end.getTime() }
}

/** Every day key from `from` to `to`, inclusive. Empty when `to` is before `from`. */
export function eachDayKey(from: DayKey, to: DayKey): DayKey[] {
  const out: DayKey[] = []
  for (let k = from; k <= to; k = addDays(k, 1)) out.push(k)
  return out
}

/** 0 = Sunday … 6 = Saturday (JS convention, as stored in routines.days). */
export function weekday(dayKey: DayKey): number {
  return dayKeyToDate(dayKey).getDay()
}

/** Start of the week containing `dayKey`. Weeks start on Monday by default (ARCHITECTURE §9). */
export function startOfWeek(dayKey: DayKey, weekStartsOn: 0 | 1 = 1): DayKey {
  const offset = (weekday(dayKey) - weekStartsOn + 7) % 7
  return addDays(dayKey, -offset)
}

/** ISO-8601 week key (`2026-W51`); ISO weeks always start on Monday. */
export function toWeekKey(dayKey: DayKey): WeekKey {
  const d = dayKeyToDate(dayKey)
  return `${getISOWeekYear(d)}-W${pad(getISOWeek(d))}` as WeekKey
}

/** Offset of local time from UTC in minutes, as stored in TimedEntry.tzOffset (Türkiye: 180). */
export function tzOffsetMinutes(at: number | Date): number {
  const d = typeof at === 'number' ? new Date(at) : at
  const offset = -d.getTimezoneOffset()
  return offset === 0 ? 0 : offset // avoid -0
}

/** "HH:mm" → minutes after midnight. */
export function parseClock(hhmm: string): number {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hhmm)
  if (!m) throw new RangeError(`Not a clock time: ${hhmm}`)
  return Number(m[1]) * 60 + Number(m[2])
}

/** Minutes after midnight → "HH:mm" (wraps around 24 h). */
export function formatClock(minutes: number): string {
  const m = ((Math.round(minutes) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`
}

/**
 * Absolute time of a clock moment within the user's day: with a 04:00 day start, 00:30 of "2026-12-19" is the night
 * after, i.e. 20 December 00:30 (the day model of ARCHITECTURE §9).
 */
export function clockMoment(dayKey: DayKey, clockMinutes: number, dayStartMinutes: number = DEFAULT_DAY_START_MINUTES): number {
  const d = dayKeyToDate(dayKey)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + (clockMinutes < dayStartMinutes ? 1 : 0), 0, clockMinutes).getTime()
}
