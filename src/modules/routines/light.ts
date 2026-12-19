import { lazy } from 'react'
import { db } from '../../core/db/db'
import { openModuleSheet } from '../../core/modules/lights'
import type { AgendaItem, ModuleContext, ModuleLight } from '../../core/modules/types'
import { occurrenceId, type ReminderOccurrence } from '../../core/reminders/types'
import { getSettings } from '../../core/db/repo'
import { clockMoment, eachDayKey, toDayKey } from '../../core/time'
import { listRoutines, runsBetween } from './data/repo'
import { routineClock, routineMinutes, runProgress, runsOn, TIME_FAMILY } from './domain/routines'
import { tw as t } from './i18n'

const sheets = () => import('./ui/sheets')
const MIN = 60_000
/** A routine without step durations fills a quarter hour on the calendar */
const DEFAULT_BLOCK_MIN = 15

async function today(ctx: ModuleContext) {
  const [routines, runs, profile] = await Promise.all([
    listRoutines(ctx.db),
    runsBetween(ctx.db, ctx.dayKey, ctx.dayKey),
    ctx.db.profile.get('profile'),
  ])
  return routines
    .filter((r) => runsOn(r, ctx.dayKey))
    .map((r) => {
      const run = runs.find((x) => x.routineId === r.id)
      return { routine: r, run, at: clockMoment(ctx.dayKey, routineClock(r, profile?.usualSleep), ctx.settings.dayStartMinutes) }
    })
    .sort((a, b) => a.at - b.at)
}

async function reminders(ctx: ModuleContext): Promise<ReminderOccurrence[]> {
  return (await today(ctx)).flatMap(({ routine, run, at }) =>
    routine.reminder && !run?.completedAt
      ? [
          {
            id: occurrenceId('routines', routine.id, at),
            moduleId: 'routines' as const,
            refId: routine.id,
            scheduledAt: at,
            category: 'routines' as const,
            title: t('reminder', { name: routine.name }),
            sheet: { moduleId: 'routines' as const, sheet: 'run', props: { id: routine.id } },
          },
        ]
      : [],
  )
}

export const light: ModuleLight = {
  widgets: [{ type: 'routines.next', sizes: ['S', 'M'], defaultSize: 'M', component: lazy(() => import('./ui/RoutinesWidget')) }],
  quickActions: [
    {
      id: 'routines.run',
      label: () => t('quick'),
      run: async () => {
        const settings = await getSettings(db)
        const now = Date.now()
        const next = (await today({ db, dayKey: toDayKey(now, settings.dayStartMinutes), settings, now })).find((x) => !x.run?.completedAt)
        openModuleSheet('routines', next ? 'run' : 'edit', next ? { id: next.routine.id } : {})
      },
    },
  ],
  dial: async (ctx) => {
    const list = await today(ctx)
    if (!list.length) return {}
    return {
      markers: list.map((x) => ({ at: x.at, kind: 'routine' as const })),
      summary: t('dial', { done: list.filter((x) => x.run?.completedAt).length, total: list.length }),
    }
  },
  timeline: async (ctx) => {
    const list = await today(ctx)
    return list.flatMap(({ routine, run }) => {
      if (!run?.completedAt) return []
      const p = runProgress(routine, run)
      return [
        {
          id: `routines:${run.id}`,
          moduleId: 'routines' as const,
          at: run.completedAt,
          title: t('timeline', { name: routine.name }),
          detail: t('timelineDetail', { done: p.done, total: p.total }),
          edit: { sheet: 'run', props: { id: routine.id } },
        },
      ]
    })
  },
  agenda: async (ctx, from, to) => {
    const [routines, runs, profile] = await Promise.all([
      listRoutines(ctx.db),
      runsBetween(ctx.db, from, to),
      ctx.db.profile.get('profile'),
    ])
    const items: AgendaItem[] = []
    for (const dayKey of eachDayKey(from, to)) {
      for (const r of routines) {
        if (!runsOn(r, dayKey)) continue
        const start = clockMoment(dayKey, routineClock(r, profile?.usualSleep), ctx.settings.dayStartMinutes)
        const run = runs.find((x) => x.routineId === r.id && x.dayKey === dayKey)
        items.push({
          id: `routines:${r.id}:${dayKey}`,
          moduleId: 'routines',
          dayKey,
          start,
          end: start + (routineMinutes(r) ?? DEFAULT_BLOCK_MIN) * MIN,
          title: r.name,
          kind: 'routine',
          family: TIME_FAMILY[r.timeOfDay],
          done: !!run?.completedAt,
          edit: { sheet: 'run', props: { id: r.id, dayKey } },
        })
      }
    }
    return items
  },
  calendarDays: async (ctx, from, to) =>
    new Set((await runsBetween(ctx.db, from, to)).filter((r) => r.doneStepIds.length > 0).map((r) => r.dayKey)),
  reminders,
  sheets: {
    edit: lazy(() => sheets().then((m) => ({ default: m.RoutineEditorSheet }))),
    run: lazy(() => sheets().then((m) => ({ default: m.RunSheet }))),
  },
}
