import type { Interval, SleepSessionRecord } from '../../../core/db/types'
import { dayKeyToDate, toDayKey, weekday, type DayKey } from '../../../core/time'

/** PRD M08 limits. */
export const NIGHT_MAX_MIN = 16 * 60
export const NIGHT_CONFIRM_MIN = 14 * 60
export const NAP_CONFIRM_MIN = 4 * 60
/** AASM/SRS: adults ≥ 7 h [R6] */
export const RECOMMENDED_MIN = 7 * 60

const MIN = 60_000
const DAY_MIN = 1440

export type SleepTimes = Pick<SleepSessionRecord, 'type' | 'start' | 'end' | 'awakenings'>

/** Minutes slept: end − start − awakenings (clipped to the session). null while still sleeping. */
export function sleepDurationMin(s: Pick<SleepSessionRecord, 'start' | 'end' | 'awakenings'>): number | null {
  if (s.end === null || s.end <= s.start) return s.end === null ? null : 0
  const end = s.end
  const awake = s.awakenings.reduce((sum, a) => {
    const from = Math.max(a.start, s.start)
    const to = Math.min(a.end, end)
    return sum + Math.max(0, to - from)
  }, 0)
  return Math.round((end - s.start - awake) / MIN)
}

/** Night sleep belongs to the day you wake up on, a nap to its own day (PRD M08, ARCHITECTURE §9). */
export function attributeSleepDay(s: Pick<SleepSessionRecord, 'type' | 'start' | 'end'>, dayStartMinutes: number): DayKey {
  return toDayKey(s.type === 'night' ? (s.end ?? s.start) : s.start, dayStartMinutes)
}

/**
 * Entry with clock times only: the wake time is on `wakeDay`; a bedtime later than the wake time (23:40 vs 07:10)
 * is on the calendar day before. Returns absolute timestamps.
 */
export function rangeFromClock(wakeDay: DayKey, bedMinutes: number, wakeMinutes: number): { start: number; end: number } {
  const base = dayKeyToDate(wakeDay)
  const end = new Date(base.getFullYear(), base.getMonth(), base.getDate(), 0, wakeMinutes).getTime()
  const startDayOffset = bedMinutes >= wakeMinutes ? -1 : 0
  const start = new Date(base.getFullYear(), base.getMonth(), base.getDate() + startDayOffset, 0, bedMinutes).getTime()
  return { start, end }
}

export type SleepIssue = 'endBeforeStart' | 'tooLong' | 'overlap'
export type SleepWarning = 'longNight' | 'longNap'

export interface SleepCheck {
  errors: SleepIssue[]
  /** Ask before saving (PRD M08: night > 14 h, nap > 4 h) */
  confirm: SleepWarning[]
}

const overlaps = (a: Interval, b: Interval) => a.start < b.end && b.start < a.end

/** Validation before saving. `others` = the other sessions to check for overlap (an ongoing one counts until now). */
export function checkSleep(s: SleepTimes, others: readonly (SleepTimes & { id?: string })[], now: number): SleepCheck {
  const errors: SleepIssue[] = []
  const confirm: SleepWarning[] = []
  const end = s.end ?? now
  if (end <= s.start) errors.push('endBeforeStart')
  const minutes = (end - s.start) / MIN
  if (s.type === 'night' && minutes > NIGHT_MAX_MIN) errors.push('tooLong')
  else if (s.type === 'night' && minutes > NIGHT_CONFIRM_MIN) confirm.push('longNight')
  if (s.type === 'nap' && minutes > NAP_CONFIRM_MIN) confirm.push('longNap')
  if (end > s.start && others.some((o) => overlaps({ start: s.start, end }, { start: o.start, end: o.end ?? now }))) {
    errors.push('overlap')
  }
  return { errors, confirm }
}

/** Clock minute (0–1439) of a moment, in local time. */
export function clockMinutes(at: number): number {
  const d = new Date(at)
  return d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60
}

/** Sleep midpoint as a clock minute (0–1439); midpoints wrap around midnight. */
export function sleepMidpoint(s: Pick<SleepSessionRecord, 'start' | 'end'>): number | null {
  if (s.end === null || s.end <= s.start) return null
  return clockMinutes(s.start + (s.end - s.start) / 2)
}

const toRad = (minute: number) => (minute / DAY_MIN) * 2 * Math.PI

/** Circular mean of clock minutes (23:50 and 00:10 average to 00:00, not 12:00). null for no values. */
export function circularMean(minutes: readonly number[]): number | null {
  if (!minutes.length) return null
  const x = minutes.reduce((s, m) => s + Math.cos(toRad(m)), 0) / minutes.length
  const y = minutes.reduce((s, m) => s + Math.sin(toRad(m)), 0) / minutes.length
  if (Math.hypot(x, y) < 1e-9) return null
  const angle = Math.atan2(y, x)
  return (((angle / (2 * Math.PI)) * DAY_MIN) % DAY_MIN + DAY_MIN) % DAY_MIN
}

/** Circular standard deviation in minutes — the regularity measure (lower = more regular). */
export function circularStdMin(minutes: readonly number[]): number | null {
  if (minutes.length < 2) return null
  const x = minutes.reduce((s, m) => s + Math.cos(toRad(m)), 0) / minutes.length
  const y = minutes.reduce((s, m) => s + Math.sin(toRad(m)), 0) / minutes.length
  const r = Math.min(1, Math.hypot(x, y))
  if (r <= 0) return null
  return (Math.sqrt(-2 * Math.log(r)) / (2 * Math.PI)) * DAY_MIN
}

/** Shortest distance between two clock minutes (0–720). */
export const clockDistance = (a: number, b: number) => {
  const d = Math.abs(a - b) % DAY_MIN
  return Math.min(d, DAY_MIN - d)
}

export type DatedSleep = Pick<SleepSessionRecord, 'type' | 'start' | 'end' | 'dayKey'>

/**
 * Social jetlag [R12]: distance between the mean sleep midpoint on free days and on work days, in minutes.
 * A night counts as a work night when the day you wake up on is a work day. null until both have ≥ 2 nights.
 */
export function socialJetlagMin(sessions: readonly DatedSleep[], workDays: readonly number[]): number | null {
  const work: number[] = []
  const free: number[] = []
  for (const s of sessions) {
    if (s.type !== 'night') continue
    const mid = sleepMidpoint(s)
    if (mid === null) continue
    ;(workDays.includes(weekday(s.dayKey)) ? work : free).push(mid)
  }
  if (work.length < 2 || free.length < 2) return null
  const a = circularMean(work)
  const b = circularMean(free)
  return a === null || b === null ? null : Math.round(clockDistance(a, b))
}

/** Mean night sleep in minutes over the sessions given (completed nights only). */
export function averageNightMin(sessions: readonly (DatedSleep & Pick<SleepSessionRecord, 'awakenings'>)[]): number | null {
  const durations = sessions
    .filter((s) => s.type === 'night')
    .map(sleepDurationMin)
    .filter((d): d is number => d !== null)
  if (!durations.length) return null
  return Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
}

/** Night sleep per wake day (naps excluded); several nights on one day add up. */
export function nightMinutesByDay(sessions: readonly (DatedSleep & Pick<SleepSessionRecord, 'awakenings'>)[]): Map<DayKey, number> {
  const out = new Map<DayKey, number>()
  for (const s of sessions) {
    if (s.type !== 'night') continue
    const d = sleepDurationMin(s)
    if (d !== null) out.set(s.dayKey, (out.get(s.dayKey) ?? 0) + d)
  }
  return out
}
