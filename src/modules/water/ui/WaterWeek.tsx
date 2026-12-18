import { useLiveQuery } from 'dexie-react-hooks'
import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import { formatLiters, formatVolume } from '../../../core/i18n/format'
import { LOCALE } from '../../../core/i18n/i18n'
import { addDays, dayKeyToDate, startOfWeek, type DayKey } from '../../../core/time'
import { ChartFrame, summarize, TimeSeriesChart, type ChartPoint } from '../../../design/charts'
import { dailyTotals } from '../data/repo'
import { NS } from '../i18n'

const dayTitle = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'long', weekday: 'long' })

/** This week's water as bars with the goal line (PRD M20 basic chart), with its table twin. */
export default function WaterWeek({ dayKey }: { dayKey: DayKey }) {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const weekdays = tc('calendar.weekdaysShort', { returnObjects: true }) as string[]
  const monday = startOfWeek(dayKey, 1)
  const rows = useLiveQuery(() => dailyTotals(db, monday, addDays(monday, 6)), [monday])
  if (!rows) return null

  const points: ChartPoint[] = rows.map((r, i) => ({
    key: r.dayKey,
    label: weekdays[i] ?? r.dayKey,
    title: dayTitle.format(dayKeyToDate(r.dayKey)),
    value: r.ml,
  }))
  const goalMl = rows.find((r) => r.dayKey === dayKey)?.goalMl ?? rows[rows.length - 1]?.goalMl ?? 0
  const s = summarize(points)
  return (
    <ChartFrame
      title={t('chart.title')}
      summary={s ? tc('charts.summary', { max: formatVolume(s.max), maxTitle: s.maxTitle, average: formatVolume(s.average) }) : tc('charts.summaryEmpty')}
      table={{
        labelHeader: tc('week.day'),
        valueHeader: t('title'),
        rows: points.map((p) => ({ key: p.key, label: p.title, value: p.value === null ? '—' : formatVolume(p.value) })),
      }}
    >
      <TimeSeriesChart
        kind="bar"
        data={points}
        family="sky"
        formatValue={formatVolume}
        formatTick={(ml) => formatLiters(ml, 1)}
        goal={{ value: goalMl, label: t('chart.goal', { value: formatVolume(goalMl) }) }}
      />
    </ChartFrame>
  )
}
