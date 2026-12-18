import { useLiveQuery } from 'dexie-react-hooks'
import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import { formatLiters, formatVolume } from '../../../core/i18n/format'
import { buildPeriod } from '../../../core/i18n/period'
import type { InsightsProps } from '../../../core/modules/types'
import { bucketMean, type DayKey } from '../../../core/time'
import { ChartFrame, summarize, TimeSeriesChart, type ChartPoint } from '../../../design/charts'
import { dailyTotals } from '../data/repo'
import { NS } from '../i18n'

/**
 * Water as bars with the goal line (PRD M20), with its table twin. The week of `dayKey` on the module screen; any
 * week, month or year on the Insights tab (a year shows each month's daily average).
 */
export default function WaterWeek({ dayKey, period }: InsightsProps) {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const p = period ?? buildPeriod('week', dayKey)
  const rows = useLiveQuery(() => dailyTotals(db, p.from, p.to), [p.from, p.to])
  if (!rows) return null

  const daily = new Map<DayKey, number>(rows.flatMap((r) => (r.ml === null ? [] : [[r.dayKey, r.ml] as const])))
  const points: ChartPoint[] = p.buckets.map((b) => ({ key: b.key, label: b.label, title: b.title, value: bucketMean(daily, b) }))
  const goalMl = rows.find((r) => r.dayKey === dayKey)?.goalMl ?? rows[rows.length - 1]?.goalMl ?? 0
  const s = summarize(points)
  return (
    <ChartFrame
      title={period ? t('title') : t('chart.title')}
      summary={s ? tc('charts.summary', { max: formatVolume(s.max), maxTitle: s.maxTitle, average: formatVolume(s.average) }) : tc('charts.summaryEmpty')}
      table={{
        labelHeader: p.kind === 'year' ? tc('insights.monthHeader') : tc('week.day'),
        valueHeader: t('title'),
        rows: points.map((pt) => ({ key: pt.key, label: pt.title, value: pt.value === null ? '—' : formatVolume(pt.value) })),
      }}
    >
      <TimeSeriesChart
        kind="bar"
        data={points}
        family="sky"
        formatValue={(ml) => formatVolume(Math.round(ml))}
        formatTick={(ml) => formatLiters(ml, 1)}
        goal={{ value: goalMl, label: t('chart.goal', { value: formatVolume(goalMl) }) }}
      />
    </ChartFrame>
  )
}
