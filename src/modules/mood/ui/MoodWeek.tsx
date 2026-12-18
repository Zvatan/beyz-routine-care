import { useLiveQuery } from 'dexie-react-hooks'
import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import { formatNumber } from '../../../core/i18n/format'
import { LOCALE } from '../../../core/i18n/i18n'
import { addDays, dayKeyToDate, startOfWeek, type DayKey } from '../../../core/time'
import { ChartFrame, summarize, TimeSeriesChart, type ChartPoint } from '../../../design/charts'
import { dailyAverages } from '../data/repo'
import { NS } from '../i18n'

const dayTitle = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'long', weekday: 'long' })

/** Mood week as a line of daily averages on a 1–5 scale (PRD M10 acceptance: weekly chart). Energy is in the table. */
export default function MoodWeek({ dayKey }: { dayKey: DayKey }) {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const weekdays = tc('calendar.weekdaysShort', { returnObjects: true }) as string[]
  const monday = startOfWeek(dayKey, 1)
  const days = useLiveQuery(() => dailyAverages(db, monday, addDays(monday, 6)), [monday])
  if (!days) return null

  const points: ChartPoint[] = days.map((d, i) => ({
    key: d.dayKey,
    label: weekdays[i] ?? d.dayKey,
    title: dayTitle.format(dayKeyToDate(d.dayKey)),
    value: d.mood === null ? null : Math.round(d.mood * 10) / 10,
  }))
  const fmt = (v: number) => formatNumber(v)
  const s = summarize(points)
  return (
    <ChartFrame
      title={t('chart.title')}
      summary={s ? tc('charts.summary', { max: fmt(s.max), maxTitle: s.maxTitle, average: fmt(s.average) }) : tc('charts.summaryEmpty')}
      table={{
        labelHeader: tc('week.day'),
        valueHeader: `${t('chart.mood')} / ${t('chart.energy')}`,
        rows: days.map((d, i) => ({
          key: d.dayKey,
          label: points[i]?.title ?? d.dayKey,
          value: `${d.mood === null ? '—' : fmt(d.mood)} / ${d.energy === null ? '—' : fmt(d.energy)}`,
        })),
      }}
    >
      <TimeSeriesChart kind="line" data={points} family="sun" formatValue={fmt} ticks={[1, 3, 5]} />
    </ChartFrame>
  )
}
