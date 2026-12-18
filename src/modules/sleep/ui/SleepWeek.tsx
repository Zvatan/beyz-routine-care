import { useLiveQuery } from 'dexie-react-hooks'
import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import { formatDuration } from '../../../core/i18n/format'
import { LOCALE } from '../../../core/i18n/i18n'
import { addDays, dayKeyToDate, startOfWeek, type DayKey } from '../../../core/time'
import { ChartFrame, summarize, TimeSeriesChart, type ChartPoint } from '../../../design/charts'
import { DEFAULT_GOAL_MIN, sessionsBetween, usualNightMin } from '../data/repo'
import { nightMinutesByDay } from '../domain/sleep'
import { NS } from '../i18n'

const dayTitle = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'long', weekday: 'long' })
const hours = (min: number) => `${Math.round((min / 60) * 10) / 10}`

/** Night sleep per wake day this week, bars against the goal (PRD M20). */
export default function SleepWeek({ dayKey }: { dayKey: DayKey }) {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const weekdays = tc('calendar.weekdaysShort', { returnObjects: true }) as string[]
  const monday = startOfWeek(dayKey, 1)
  const data = useLiveQuery(async () => {
    const [sessions, profile] = await Promise.all([sessionsBetween(db, monday, addDays(monday, 6)), db.profile.get('profile')])
    return { byDay: nightMinutesByDay(sessions), goal: usualNightMin(profile?.usualSleep) ?? DEFAULT_GOAL_MIN }
  }, [monday])
  if (!data) return null

  const points: ChartPoint[] = Array.from({ length: 7 }, (_, i) => {
    const key = addDays(monday, i)
    return { key, label: weekdays[i] ?? key, title: dayTitle.format(dayKeyToDate(key)), value: data.byDay.get(key) ?? null }
  })
  const s = summarize(points)
  return (
    <ChartFrame
      title={t('chart.title')}
      summary={s ? tc('charts.summary', { max: formatDuration(s.max), maxTitle: s.maxTitle, average: formatDuration(s.average) }) : tc('charts.summaryEmpty')}
      table={{
        labelHeader: tc('week.day'),
        valueHeader: t('title'),
        rows: points.map((p) => ({ key: p.key, label: p.title, value: p.value === null ? '—' : formatDuration(p.value) })),
      }}
    >
      <TimeSeriesChart
        kind="bar"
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
