import { useLiveQuery } from 'dexie-react-hooks'
import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import { useSettings } from '../../../core/hooks/useToday'
import { formatTime } from '../../../core/i18n/format'
import { LOCALE } from '../../../core/i18n/i18n'
import { addDays, dayKeyToDate, startOfWeek, type DayKey } from '../../../core/time'
import { ChartFrame, summarize, TimeSeriesChart, type ChartPoint } from '../../../design/charts'
import { dailyTotals } from '../data/repo'
import { caffeineCurve, type Dose } from '../domain/caffeine'
import { NS } from '../i18n'

const dayTitle = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'long', weekday: 'long' })
const pad = (n: number) => String(n).padStart(2, '0')

/** Estimated caffeine in the body over the day, hourly, until two hours after bedtime (X05). */
export function CaffeineCurve({ doses, from, bed, halfLifeHours }: { doses: Dose[]; from: number; bed: number; halfLifeHours: number }) {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const curve = caffeineCurve(doses, from, bed + 2 * 3_600_000, 60, halfLifeHours)
  const points: ChartPoint[] = curve.map((p) => ({
    key: String(p.at),
    label: pad(new Date(p.at).getHours()),
    title: formatTime(p.at),
    value: Math.round(p.mg),
  }))
  const s = summarize(points)
  const mg = (v: number) => t('mg', { value: Math.round(v) })
  return (
    <ChartFrame
      title={t('curve.title')}
      summary={s ? tc('charts.summary', { max: mg(s.max), maxTitle: s.maxTitle, average: mg(s.average) }) : tc('charts.summaryEmpty')}
      table={{ labelHeader: tc('common.time'), valueHeader: t('title'), rows: points.map((p) => ({ key: p.key, label: p.title, value: mg(p.value ?? 0) })) }}
    >
      <TimeSeriesChart kind="line" data={points} family="sand" formatValue={mg} />
    </ChartFrame>
  )
}

/** This week's caffeine as bars against the daily limit. */
export default function CaffeineWeek({ dayKey }: { dayKey: DayKey }) {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const settings = useSettings()
  const weekdays = tc('calendar.weekdaysShort', { returnObjects: true }) as string[]
  const monday = startOfWeek(dayKey, 1)
  const rows = useLiveQuery(() => dailyTotals(db, monday, addDays(monday, 6)), [monday])
  if (!rows) return null
  const points: ChartPoint[] = rows.map((r, i) => ({ key: r.dayKey, label: weekdays[i] ?? r.dayKey, title: dayTitle.format(dayKeyToDate(r.dayKey)), value: r.mg }))
  const mg = (v: number) => t('mg', { value: Math.round(v) })
  const s = summarize(points)
  const limit = settings.caffeine.dailyLimitMg
  return (
    <ChartFrame
      title={t('chart.title')}
      summary={s ? tc('charts.summary', { max: mg(s.max), maxTitle: s.maxTitle, average: mg(s.average) }) : tc('charts.summaryEmpty')}
      table={{ labelHeader: tc('week.day'), valueHeader: t('title'), rows: points.map((p) => ({ key: p.key, label: p.title, value: p.value === null ? '—' : mg(p.value) })) }}
    >
      <TimeSeriesChart kind="bar" data={points} family="sand" formatValue={mg} goal={{ value: limit, label: t('chart.limit', { value: limit }) }} />
    </ChartFrame>
  )
}
