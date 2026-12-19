import { lazy } from 'react'
import { db } from '../../core/db/db'
import { openModuleSheet } from '../../core/modules/lights'
import type { AgendaItem, ModuleContext, ModuleLight } from '../../core/modules/types'
import { occurrenceId, type ReminderOccurrence } from '../../core/reminders/types'
import { addDays, isDayKey } from '../../core/time'
import { completionsBetween, getTask, listLists, moveTaskToDay, reopenTask, scheduleTask, tasksDueBetween } from './data/repo'
import { dueMoment } from './domain/tasks'
import { tw as t } from './i18n'
import { matchTask } from './nlp'

const sheets = () => import('./ui/sheets')
const MIN = 60_000
/** A timed task without a duration fills half an hour on the calendar */
const DEFAULT_BLOCK_MIN = 30

async function reminders(ctx: ModuleContext): Promise<ReminderOccurrence[]> {
  const tasks = await tasksDueBetween(ctx.db, addDays(ctx.dayKey, -1), addDays(ctx.dayKey, 1))
  return tasks.flatMap((task) => {
    if (task.status !== 'open' || task.reminderOffsetMin === undefined) return []
    const at = dueMoment(task, ctx.settings.dayStartMinutes)
    if (at === null) return []
    const scheduledAt = at - task.reminderOffsetMin * MIN
    return [
      {
        id: occurrenceId('tasks', task.id, scheduledAt),
        moduleId: 'tasks' as const,
        refId: task.id,
        scheduledAt,
        category: 'tasks' as const,
        title: t('reminder', { title: task.title }),
        sheet: {
          moduleId: 'tasks' as const,
          sheet: 'edit',
          props: { id: task.id },
        },
      },
    ]
  })
}

export const light: ModuleLight = {
  widgets: [
    {
      type: 'tasks.today',
      sizes: ['M', 'L'],
      defaultSize: 'M',
      component: lazy(() => import('./ui/TasksWidget')),
    },
  ],
  quickActions: [
    {
      id: 'tasks.add',
      label: () => t('quick'),
      run: async () => openModuleSheet('tasks', 'edit', {}),
    },
  ],
  nlpMatchers: [matchTask],
  dial: async (ctx) => {
    const due = (await tasksDueBetween(ctx.db, ctx.dayKey, ctx.dayKey)).filter((x) => !x.parentId)
    const doneToday = await completionsBetween(ctx.db, ctx.dayKey, ctx.dayKey)
    const markers = due.flatMap((task) => {
      const at = task.status === 'open' ? dueMoment(task, ctx.settings.dayStartMinutes) : null
      return at === null ? [] : [{ at, kind: 'task' as const }]
    })
    const total = due.filter((x) => x.status === 'open').length + doneToday.length
    return {
      markers,
      ...(total ? { summary: t('dial', { done: doneToday.length, total }) } : {}),
    }
  },
  timeline: async (ctx) => {
    const rows = await completionsBetween(ctx.db, ctx.dayKey, ctx.dayKey)
    const tasks = new Map((await db.tasks.bulkGet(rows.map((r) => r.taskId))).flatMap((x) => (x ? [[x.id, x] as const] : [])))
    return rows.map((r) => ({
      id: `tasks:${r.id}`,
      moduleId: 'tasks' as const,
      at: r.at,
      title: t('timeline.done'),
      detail: tasks.get(r.taskId)?.title,
      edit: { sheet: 'edit', props: { id: r.taskId } },
    }))
  },
  agenda: async (ctx, from, to) => {
    const [due, done, lists] = await Promise.all([
      tasksDueBetween(ctx.db, from, to),
      completionsBetween(ctx.db, from, to),
      listLists(ctx.db),
    ])
    // A task wears its list's colour on the planner; inbox tasks are rose
    const familyOf = (listId?: string) => lists.find((l) => l.id === listId)?.family ?? 'rose'
    const items: AgendaItem[] = due
      .filter((task) => !task.parentId && task.status === 'open')
      .map((task) => {
        const start = dueMoment(task, ctx.settings.dayStartMinutes)
        const end = start === null ? undefined : (task.scheduledEnd ?? start + (task.durationMin ?? DEFAULT_BLOCK_MIN) * MIN)
        return {
          id: `tasks:${task.id}`,
          moduleId: 'tasks',
          dayKey: task.dueDayKey ?? from,
          ...(start === null ? {} : { start, end }),
          title: task.title,
          kind: 'task',
          family: familyOf(task.listId),
          movable: true,
          edit: { sheet: 'edit', props: { id: task.id } },
        }
      })
    // Finished ones stay visible where they were done, struck through
    const doneTasks = new Map((await db.tasks.bulkGet(done.map((c) => c.taskId))).flatMap((x) => (x ? [[x.id, x] as const] : [])))
    for (const c of done) {
      const task = doneTasks.get(c.taskId)
      if (!task || task.parentId) continue
      items.push({
        id: `tasks:done:${c.id}`,
        moduleId: 'tasks',
        dayKey: c.dayKey,
        title: task.title,
        kind: 'task',
        done: true,
        edit: { sheet: 'edit', props: { id: task.id } },
      })
    }
    return items
  },
  calendarDays: async (ctx, from, to) => {
    const [due, done] = await Promise.all([tasksDueBetween(ctx.db, from, to), completionsBetween(ctx.db, from, to)])
    return new Set([...due.flatMap((x) => (x.status === 'open' && x.dueDayKey ? [x.dueDayKey] : [])), ...done.map((c) => c.dayKey)])
  },
  reminders,
  checkinSteps: [
    {
      id: 'tasks.priorities',
      kind: 'morning',
      order: 50,
      component: lazy(() =>
        import('./ui/CheckinSteps').then((m) => ({
          default: m.PrioritiesStep,
        })),
      ),
    },
    {
      id: 'tasks.tomorrow',
      kind: 'evening',
      order: 40,
      component: lazy(() => import('./ui/CheckinSteps').then((m) => ({ default: m.TomorrowStep }))),
    },
  ],
  sheets: {
    edit: lazy(() => sheets().then((m) => ({ default: m.TaskEditorSheet }))),
    list: lazy(() => sheets().then((m) => ({ default: m.ListEditorSheet }))),
  },
  actions: {
    // Planner (PRD M03): drop a task on an hour or another day
    schedule: {
      run: async (payload) => {
        if (typeof payload.id !== 'string' || typeof payload.start !== 'number' || typeof payload.end !== 'number') return
        await scheduleTask(db, payload.id, payload.start, payload.end)
        return payload.id
      },
    },
    moveToDay: {
      run: async (payload) => {
        if (typeof payload.id !== 'string' || !isDayKey(payload.dayKey) || !(await getTask(db, payload.id))) return
        await moveTaskToDay(db, payload.id, payload.dayKey)
        return payload.id
      },
    },
    reopen: {
      run: async (payload) => {
        if (typeof payload.id === 'string') await reopenTask(db, payload.id)
      },
    },
  },
}
