import { addDays, dayKeyToDate, startOfWeek, toDayKey, type DayKey } from './dayKey'

/** Analiz dönemleri (PRD M20). "Gün" is the Today screen itself; charts start at a week. */
export type PeriodKind = 'week' | 'month' | 'year'

/** One bar or point: a day (week, month) or a month (year). */
export interface PeriodBucket {
  key: string
  from: DayKey
  to: DayKey
}

export interface PeriodRange {
  kind: PeriodKind
  from: DayKey
  to: DayKey
  buckets: PeriodBucket[]
}

const keyOf = (d: Date) => toDayKey(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12), 0)

/** The week, calendar month or calendar year that contains `anchor`, cut into buckets. */
export function periodRange(kind: PeriodKind, anchor: DayKey, weekStartsOn: 0 | 1 = 1): PeriodRange {
  const d = dayKeyToDate(anchor)
  if (kind === 'week') {
    const from = startOfWeek(anchor, weekStartsOn)
    const buckets = Array.from({ length: 7 }, (_, i) => addDays(from, i)).map((k) => ({ key: k, from: k, to: k }))
    return { kind, from, to: addDays(from, 6), buckets }
  }
  if (kind === 'month') {
    const from = keyOf(new Date(d.getFullYear(), d.getMonth(), 1))
    const to = keyOf(new Date(d.getFullYear(), d.getMonth() + 1, 0))
    const days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
    const buckets = Array.from({ length: days }, (_, i) => addDays(from, i)).map((k) => ({ key: k, from: k, to: k }))
    return { kind, from, to, buckets }
  }
  const buckets = Array.from({ length: 12 }, (_, m) => ({
    key: `${d.getFullYear()}-${String(m + 1).padStart(2, '0')}`,
    from: keyOf(new Date(d.getFullYear(), m, 1)),
    to: keyOf(new Date(d.getFullYear(), m + 1, 0)),
  }))
  return { kind, from: buckets[0]?.from ?? anchor, to: buckets[11]?.to ?? anchor, buckets }
}

/** The anchor `delta` periods before (negative) or after. Month steps keep to the 1st, so 31 Jan + 1 month = February. */
export function shiftPeriod(kind: PeriodKind, anchor: DayKey, delta: number): DayKey {
  if (kind === 'week') return addDays(anchor, delta * 7)
  const d = dayKeyToDate(anchor)
  return kind === 'month' ? keyOf(new Date(d.getFullYear(), d.getMonth() + delta, 1)) : keyOf(new Date(d.getFullYear() + delta, 0, 1))
}

/**
 * Value of a bucket: the day's own value, or for a month bucket the mean over the days that have one (a month with
 * three logged days is not divided by thirty). Null when nothing was logged.
 */
export function bucketMean(daily: ReadonlyMap<DayKey, number>, bucket: PeriodBucket): number | null {
  let sum = 0
  let n = 0
  for (let k = bucket.from; k <= bucket.to; k = addDays(k, 1)) {
    const v = daily.get(k)
    if (v === undefined) continue
    sum += v
    n += 1
  }
  return n ? sum / n : null
}
