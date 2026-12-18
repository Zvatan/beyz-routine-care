import { useLiveQuery } from 'dexie-react-hooks'
import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import { useSettings } from '../../../core/hooks/useToday'
import { formatTime } from '../../../core/i18n/format'
import { buildPeriod } from '../../../core/i18n/period'
import type { InsightsProps } from '../../../core/modules/types'
import { bucketMean, type DayKey } from '../../../core/time'
import { ChartFrame, summarize, TimeSeriesChart, type ChartPoint } from '../../../design/charts'
import { dailyTotals } from '../data/repo'
import { caffeineCurve, type Dose } from '../domain/caffeine'
import { NS } from '../i18n'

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

/** Caffeine as bars against the daily limit: the week of `dayKey`, or any period on the Insights tab. */
export default function CaffeineWeek({ dayKey, period }: InsightsProps) {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const settings = useSettings()
  const p = period ?? buildPeriod('week', dayKey)
  const rows = useLiveQuery(() => dailyTotals(db, p.from, p.to), [p.from, p.to])
  if (!rows) return null
  const daily = new Map<DayKey, number>(rows.flatMap((r) => (r.mg === null ? [] : [[r.dayKey, r.mg] as const])))
  const points: ChartPoint[] = p.buckets.map((b) => {
    const v = bucketMean(daily, b)
    return { key: b.key, label: b.label, title: b.title, value: v === null ? null : Math.round(v) }
  })
  const mg = (v: number) => t('mg', { value: Math.round(v) })
  const s = summarize(points)
  const limit = settings.caffeine.dailyLimitMg
  return (
    <ChartFrame
      title={period ? t('title') : t('chart.title')}
      summary={s ? tc('charts.summary', { max: mg(s.max), maxTitle: s.maxTitle, average: mg(s.average) }) : tc('charts.summaryEmpty')}
      table={{
        labelHeader: p.kind === 'year' ? tc('insights.monthHeader') : tc('week.day'),
        valueHeader: t('title'),
        rows: points.map((pt) => ({ key: pt.key, label: pt.title, value: pt.value === null ? '—' : mg(pt.value) })),
      }}
    >
      <TimeSeriesChart kind="bar" data={points} family="sand" formatValue={mg} goal={{ value: limit, label: t('chart.limit', { value: limit }) }} />
    </ChartFrame>
  )
}
