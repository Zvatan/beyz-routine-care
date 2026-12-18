import { useLiveQuery } from 'dexie-react-hooks'
import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import { formatNumber } from '../../../core/i18n/format'
import { buildPeriod } from '../../../core/i18n/period'
import type { InsightsProps } from '../../../core/modules/types'
import { bucketMean, type DayKey } from '../../../core/time'
import { ChartFrame, summarize, TimeSeriesChart, type ChartPoint } from '../../../design/charts'
import { dailyAverages } from '../data/repo'
import { NS } from '../i18n'

const round1 = (v: number | null) => (v === null ? null : Math.round(v * 10) / 10)

/** Mood as a line of daily averages on a 1–5 scale (PRD M10 / M20). Energy is in the table. */
export default function MoodWeek({ dayKey, period }: InsightsProps) {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const p = period ?? buildPeriod('week', dayKey)
  const days = useLiveQuery(() => dailyAverages(db, p.from, p.to), [p.from, p.to])
  if (!days) return null

  const mood = new Map<DayKey, number>(days.flatMap((d) => (d.mood === null ? [] : [[d.dayKey, d.mood] as const])))
  const energy = new Map<DayKey, number>(days.flatMap((d) => (d.energy === null ? [] : [[d.dayKey, d.energy] as const])))
  const rows = p.buckets.map((b) => ({ b, mood: round1(bucketMean(mood, b)), energy: round1(bucketMean(energy, b)) }))
  const points: ChartPoint[] = rows.map(({ b, mood: v }) => ({ key: b.key, label: b.label, title: b.title, value: v }))
  const fmt = (v: number) => formatNumber(v)
  const s = summarize(points)
  return (
    <ChartFrame
      title={period ? t('title') : t('chart.title')}
      summary={s ? tc('charts.summary', { max: fmt(s.max), maxTitle: s.maxTitle, average: fmt(s.average) }) : tc('charts.summaryEmpty')}
      table={{
        labelHeader: p.kind === 'year' ? tc('insights.monthHeader') : tc('week.day'),
        valueHeader: `${t('chart.mood')} / ${t('chart.energy')}`,
        rows: rows.map(({ b, mood: m, energy: e }) => ({ key: b.key, label: b.title, value: `${m === null ? '—' : fmt(m)} / ${e === null ? '—' : fmt(e)}` })),
      }}
    >
      <TimeSeriesChart kind="line" data={points} family="sun" formatValue={fmt} ticks={[1, 3, 5]} />
    </ChartFrame>
  )
}
