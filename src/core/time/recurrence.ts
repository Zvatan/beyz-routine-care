import type { RecurrenceRule } from '../db/types'
import { addDays, dayKeyToDate, diffDays, weekday, type DayKey } from './dayKey'

/**
 * Recurrence rules (ARCHITECTURE §9): every day, chosen weekdays, a day of the month (pinned to the last day in short
 * months), yearly (29 Feb → 28 Feb in common years), every N days, N days after completion, and cyclic (X days on,
 * Y days off). Our own small engine — no RRULE. All functions are pure and work on day keys only.
 */

/** Longest search for the next occurrence: a yearly rule on 29 Feb repeats within 4 years. */
const SEARCH_LIMIT_DAYS = 366 * 4 + 1

const daysInMonth = (year: number, monthIndex: number) => new Date(year, monthIndex + 1, 0).getDate()

/** Day-of-month a `monthDay` rule lands on in the given month: 31 → 30 in April, → 28/29 in February. */
export function pinnedMonthDay(monthDay: number, year: number, monthIndex: number): number {
  return Math.min(Math.max(1, Math.round(monthDay)), daysInMonth(year, monthIndex))
}

function inBounds(rule: RecurrenceRule, dayKey: DayKey): boolean {
  if (dayKey < rule.anchorDayKey) return false
  return !rule.until || dayKey <= rule.until
}

const positive = (n: number | undefined, fallback = 1) => (n !== undefined && Number.isFinite(n) && n >= 1 ? Math.floor(n) : fallback)

/**
 * Whether a calendar-based rule produces an occurrence on `dayKey`. For `afterCompletion` the occurrence depends on the
 * last completion: pass it as `lastDoneDayKey` (none yet → due on the anchor day).
 */
export function occursOn(rule: RecurrenceRule, dayKey: DayKey, lastDoneDayKey?: DayKey): boolean {
  if (!inBounds(rule, dayKey)) return false
  const d = dayKeyToDate(dayKey)
  switch (rule.type) {
    case 'daily':
      return true
    case 'weekdays':
      return (rule.days ?? []).includes(weekday(dayKey))
    case 'monthDay': {
      const target = rule.monthDay ?? dayKeyToDate(rule.anchorDayKey).getDate()
      return d.getDate() === pinnedMonthDay(target, d.getFullYear(), d.getMonth())
    }
    case 'yearly': {
      const a = dayKeyToDate(rule.anchorDayKey)
      if (d.getMonth() !== a.getMonth()) return false
      return d.getDate() === pinnedMonthDay(a.getDate(), d.getFullYear(), d.getMonth())
    }
    case 'everyNDays':
      return diffDays(rule.anchorDayKey, dayKey) % positive(rule.n) === 0
    case 'cyclic': {
      const on = positive(rule.on)
      const off = Math.max(0, Math.floor(rule.off ?? 0))
      return diffDays(rule.anchorDayKey, dayKey) % (on + off) < on
    }
    case 'afterCompletion':
      return dayKey === afterCompletionDue(rule, lastDoneDayKey)
  }
}

/** Due day of an "N days after completion" rule: the anchor until the first completion, then completion + N. */
export function afterCompletionDue(rule: RecurrenceRule, lastDoneDayKey?: DayKey): DayKey {
  if (!lastDoneDayKey) return rule.anchorDayKey
  const next = addDays(lastDoneDayKey, positive(rule.n))
  return next < rule.anchorDayKey ? rule.anchorDayKey : next
}

/**
 * The first occurrence on or after `from` (or strictly after, with `inclusive: false`); null when the rule has ended
 * (`until`) or never fires (weekdays rule without days).
 */
export function nextOccurrence(
  rule: RecurrenceRule,
  from: DayKey,
  options: { inclusive?: boolean; lastDoneDayKey?: DayKey } = {},
): DayKey | null {
  const start = options.inclusive === false ? addDays(from, 1) : from
  if (rule.type === 'afterCompletion') {
    const due = afterCompletionDue(rule, options.lastDoneDayKey)
    const day = due < start ? start : due
    return inBounds(rule, day) ? day : null
  }
  if (rule.type === 'weekdays' && !(rule.days ?? []).length) return null
  let day = start < rule.anchorDayKey ? rule.anchorDayKey : start
  for (let i = 0; i <= SEARCH_LIMIT_DAYS; i++, day = addDays(day, 1)) {
    if (rule.until && day > rule.until) return null
    if (occursOn(rule, day)) return day
  }
  return null
}

/** Every occurrence from `from` to `to` inclusive (calendar views). `afterCompletion` yields its single due day. */
export function occurrencesBetween(rule: RecurrenceRule, from: DayKey, to: DayKey, lastDoneDayKey?: DayKey): DayKey[] {
  const out: DayKey[] = []
  if (to < from) return out
  if (rule.type === 'afterCompletion') {
    const due = afterCompletionDue(rule, lastDoneDayKey)
    return due >= from && due <= to && inBounds(rule, due) ? [due] : []
  }
  for (let day = from; day <= to; day = addDays(day, 1)) if (occursOn(rule, day)) out.push(day)
  return out
}

/**
 * The due day after completing the occurrence of `occurrenceDayKey` on `doneDayKey` (PRD M04): calendar rules move to
 * their next occurrence that is neither the finished one nor in the past — an overdue daily task completed late does not
 * leave a pile of overdue copies; "after completion" rules count from the day it was done. Null when the rule ended.
 */
export function dueAfterCompletion(rule: RecurrenceRule, occurrenceDayKey: DayKey, doneDayKey: DayKey): DayKey | null {
  if (rule.type === 'afterCompletion')
    return nextOccurrence(rule, doneDayKey, {
      inclusive: false,
      lastDoneDayKey: doneDayKey,
    })
  const after = addDays(occurrenceDayKey, 1)
  const from = after > doneDayKey ? after : addDays(doneDayKey, 1)
  return nextOccurrence(rule, from)
}
