import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../../core/db/db'
import { dayFlagsBetween } from '../../../core/dayflags/dayFlags'
import type { HabitRecord } from '../../../core/db/types'
import { useSettings } from '../../../core/hooks/useToday'
import { useModuleLights } from '../../../core/modules/lights'
import { addDays, eachDayKey, type DayKey } from '../../../core/time'
import { habitInput, listHabits, logsBetween } from '../data/repo'
import { consistency, currentPeriod, dayStatus, isScheduledDay, streak, targetOn, type DayStatus, type HabitPeriod } from '../domain/habits'

export interface HabitView {
  habit: HabitRecord
  status: DayStatus
  /** The day's logged amount and target (halved on hard and sick days) */
  value: number
  target: number
  period: HabitPeriod
  streak: number
  consistency: number | null
  /** Oldest first */
  history: { dayKey: DayKey; status: DayStatus }[]
  linked: boolean
  /** Today is a day the habit is expected (or an "X times" habit, which fits any day) */
  dueToday: boolean
}

/** How far back the screen looks: 30-day consistency plus a full first period. */
const LOOKBACK_DAYS = 62

/** Every habit with its state as of `dayKey`, live (linked metrics included, through the enabled modules). */
export function useHabits(dayKey: DayKey): HabitView[] | undefined {
  const { lights } = useModuleLights()
  const { weekStartsOn } = useSettings()
  return useLiveQuery(async () => {
    const from = addDays(dayKey, -LOOKBACK_DAYS)
    const [habits, logs, flags] = await Promise.all([listHabits(db), logsBetween(db, from, dayKey), dayFlagsBetween(db, from, dayKey)])
    const views: HabitView[] = []
    for (const habit of habits) {
      const link = habit.linkedMetric
      const metric = link ? lights.get(link.moduleId)?.metrics?.[link.metricId] : undefined
      const linkedValues = metric ? await metric.daily(db, from, dayKey) : undefined
      const input = habitInput(habit, logs, flags, weekStartsOn, linkedValues)
      const periodic = habit.frequency.type === 'timesPerWeek' || habit.frequency.type === 'timesPerMonth'
      views.push({
        habit,
        status: dayStatus(input, dayKey),
        value: input.values.get(dayKey)?.value ?? 0,
        target: targetOn(input.habit, flags.get(dayKey)),
        period: currentPeriod(input, dayKey),
        streak: streak(input, dayKey),
        consistency: consistency(input, dayKey),
        history: eachDayKey(addDays(dayKey, -13), dayKey).map((d) => ({ dayKey: d, status: dayStatus(input, d) })),
        linked: !!metric,
        dueToday: periodic || isScheduledDay(habit, dayKey),
      })
    }
    return views
  }, [dayKey, lights, weekStartsOn])
}
