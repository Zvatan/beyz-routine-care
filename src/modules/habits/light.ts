import { lazy } from 'react'
import { db } from '../../core/db/db'
import { dayKeysWithRows } from '../../core/db/repo'
import { dayFlagsBetween } from '../../core/dayflags/dayFlags'
import { openModuleSheet } from '../../core/modules/lights'
import type { ModuleContext, ModuleLight } from '../../core/modules/types'
import { occurrenceId, type ReminderOccurrence } from '../../core/reminders/types'
import { clockMoment, parseClock } from '../../core/time'
import { habitInput, listHabits, logsBetween, setDayValue } from './data/repo'
import { dayStatus, isScheduledDay } from './domain/habits'
import { tw as t } from './i18n'

const sheets = () => import('./ui/sheets')

async function reminders(ctx: ModuleContext): Promise<ReminderOccurrence[]> {
  const [habits, logs, flags] = await Promise.all([
    listHabits(ctx.db),
    logsBetween(ctx.db, ctx.dayKey, ctx.dayKey),
    dayFlagsBetween(ctx.db, ctx.dayKey, ctx.dayKey),
  ])
  return habits.flatMap((habit) => {
    if (!habit.reminderTime || habit.linkedMetric) return []
    const periodic = habit.frequency.type === 'timesPerWeek' || habit.frequency.type === 'timesPerMonth'
    if (!periodic && !isScheduledDay(habit, ctx.dayKey)) return []
    const status = dayStatus(habitInput(habit, logs, flags, ctx.settings.weekStartsOn), ctx.dayKey)
    if (status === 'done' || status === 'skipped') return []
    const scheduledAt = clockMoment(ctx.dayKey, parseClock(habit.reminderTime), ctx.settings.dayStartMinutes)
    return [
      {
        id: occurrenceId('habits', habit.id, scheduledAt),
        moduleId: 'habits' as const,
        refId: habit.id,
        scheduledAt,
        category: 'habits' as const,
        title: t('reminder', { name: habit.name }),
        route: '/m/habits',
      },
    ]
  })
}

export const light: ModuleLight = {
  widgets: [{ type: 'habits.today', sizes: ['M', 'L'], defaultSize: 'M', component: lazy(() => import('./ui/HabitsWidget')) }],
  quickActions: [{ id: 'habits.today', label: () => t('quick'), run: async () => openModuleSheet('habits', 'today', {}) }],
  timeline: async (ctx) => {
    const [habits, logs] = await Promise.all([listHabits(ctx.db), logsBetween(ctx.db, ctx.dayKey, ctx.dayKey)])
    const byId = new Map(habits.map((h) => [h.id, h]))
    return logs.flatMap((log) => {
      const habit = byId.get(log.habitId)
      if (!habit || log.status === 'skipped') return []
      return [
        {
          id: `habits:${log.id}`,
          moduleId: 'habits' as const,
          at: log.at,
          title: t('timeline', { name: habit.name }),
          detail:
            habit.kind === 'boolean'
              ? t('status.done')
              : `${log.value} / ${habit.target}${habit.kind === 'duration' ? ` ${t('units.minutesShort')}` : habit.unit ? ` ${habit.unit}` : ''}`,
          remove: () => setDayValue(db, habit, log.dayKey, 0),
        },
      ]
    })
  },
  calendarDays: (ctx, from, to) => dayKeysWithRows(ctx.db.habitLogs, from, to),
  reminders,
  checkinSteps: [{ id: 'habits.unchecked', kind: 'evening', order: 50, component: lazy(() => import('./ui/CheckinStep')) }],
  sheets: {
    edit: lazy(() => sheets().then((m) => ({ default: m.HabitEditorSheet }))),
    log: lazy(() => sheets().then((m) => ({ default: m.LogSheet }))),
    dayMode: lazy(() => sheets().then((m) => ({ default: m.DayModeSheet }))),
    today: lazy(() => sheets().then((m) => ({ default: m.TodayHabitsSheet }))),
  },
}
