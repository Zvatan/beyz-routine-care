import { useLiveQuery } from 'dexie-react-hooks'
import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import { formatDuration } from '../../../core/i18n/format'
import { buildPeriod } from '../../../core/i18n/period'
import type { InsightsProps } from '../../../core/modules/types'
import { bucketMean } from '../../../core/time'
import { ChartFrame, summarize, TimeSeriesChart, type ChartPoint } from '../../../design/charts'
import { DEFAULT_GOAL_MIN, sessionsBetween, usualNightMin } from '../data/repo'
import { nightMinutesByDay } from '../domain/sleep'
import { NS } from '../i18n'

const hours = (min: number) => `${Math.round((min / 60) * 10) / 10}`

/** Night sleep per wake day as a line against the goal (PRD M20: sleep duration is a line). */
export default function SleepWeek({ dayKey, period }: InsightsProps) {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const p = period ?? buildPeriod('week', dayKey)
  const data = useLiveQuery(async () => {
    const [sessions, profile] = await Promise.all([sessionsBetween(db, p.from, p.to), db.profile.get('profile')])
    return { byDay: nightMinutesByDay(sessions), goal: usualNightMin(profile?.usualSleep) ?? DEFAULT_GOAL_MIN }
  }, [p.from, p.to])
  if (!data) return null

  const points: ChartPoint[] = p.buckets.map((b) => {
    const v = bucketMean(data.byDay, b)
    return { key: b.key, label: b.label, title: b.title, value: v === null ? null : Math.round(v) }
  })
  const s = summarize(points)
  return (
    <ChartFrame
      title={period ? t('title') : t('chart.title')}
      summary={s ? tc('charts.summary', { max: formatDuration(s.max), maxTitle: s.maxTitle, average: formatDuration(s.average) }) : tc('charts.summaryEmpty')}
      table={{
        labelHeader: p.kind === 'year' ? tc('insights.monthHeader') : tc('week.day'),
        valueHeader: t('title'),
        rows: points.map((pt) => ({ key: pt.key, label: pt.title, value: pt.value === null ? '—' : formatDuration(pt.value) })),
      }}
    >
      <TimeSeriesChart
        kind="line"
        data={points}
        family="lavender"
        formatValue={formatDuration}
        formatTick={(m) => tc('units.hours', { value: hours(m) })}
        ticks={[0, 240, 480, 720]}
        goal={{ value: data.goal, label: t('chart.goal', { value: formatDuration(data.goal) }) }}
      />
    </ChartFrame>
  )
}
