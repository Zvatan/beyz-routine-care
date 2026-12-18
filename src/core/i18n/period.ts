import { dayKeyToDate, periodRange, type DayKey, type PeriodBucket, type PeriodKind, type PeriodRange } from '../time'
import { LOCALE } from './i18n'

export interface LabelledBucket extends PeriodBucket {
  /** Axis label: "Pzt", "14", "Oca" */
  label: string
  /** Value card and table row: "18 Aralık Cuma", "Ocak 2026" */
  title: string
}

/** A period ready for charts: buckets with labels and the period's own title ("14–20 Aralık", "Aralık 2026", "2026"). */
export interface InsightPeriod extends Omit<PeriodRange, 'buckets'> {
  buckets: LabelledBucket[]
  title: string
}

const weekdayShort = new Intl.DateTimeFormat(LOCALE, { weekday: 'short' })
const dayLong = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'long', weekday: 'long' })
const dayMonth = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'long' })
const monthShort = new Intl.DateTimeFormat(LOCALE, { month: 'short' })
const monthYear = new Intl.DateTimeFormat(LOCALE, { month: 'long', year: 'numeric' })

export function buildPeriod(kind: PeriodKind, anchor: DayKey, weekStartsOn: 0 | 1 = 1): InsightPeriod {
  const range = periodRange(kind, anchor, weekStartsOn)
  const from = dayKeyToDate(range.from)
  const to = dayKeyToDate(range.to)
  const buckets = range.buckets.map((b) => {
    const d = dayKeyToDate(b.from)
    if (kind === 'year') return { ...b, label: monthShort.format(d), title: monthYear.format(d) }
    return { ...b, label: kind === 'week' ? weekdayShort.format(d) : String(d.getDate()), title: dayLong.format(d) }
  })
  const title = kind === 'week' ? dayMonth.formatRange(from, to) : kind === 'month' ? monthYear.format(from) : String(from.getFullYear())
  return { ...range, buckets, title }
}
