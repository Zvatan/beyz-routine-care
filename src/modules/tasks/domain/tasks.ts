import type { TaskRecord } from '../../../core/db/types'
import { addDays, clockMoment, diffDays, dueAfterCompletion, parseClock, type DayKey } from '../../../core/time'

/** Task logic (PRD M04): which view a task belongs to, ordering, completing (with recurrence), snoozing. Pure. */

export type TaskLike = Pick<
  TaskRecord,
  | 'id'
  | 'title'
  | 'status'
  | 'priority'
  | 'dueDayKey'
  | 'dueTime'
  | 'order'
  | 'recurrence'
  | 'scheduledStart'
  | 'scheduledEnd'
  | 'parentId'
  | 'completedAt'
>

export type TaskBucket = 'overdue' | 'today' | 'upcoming' | 'someday' | 'done'

export function taskBucket(task: Pick<TaskLike, 'status' | 'dueDayKey'>, today: DayKey): TaskBucket {
  if (task.status !== 'open') return 'done'
  if (!task.dueDayKey) return 'someday'
  if (task.dueDayKey < today) return 'overdue'
  return task.dueDayKey === today ? 'today' : 'upcoming'
}

/**
 * Order inside a day: timed tasks by time first, then by priority (high first), then the manual order. Overdue tasks
 * keep their own oldest-first order and are shown with a neutral "gecikti" label, never in red (PRD M04).
 */
export function compareTasks(a: TaskLike, b: TaskLike): number {
  const ta = a.dueTime ? parseClock(a.dueTime) : null
  const tb = b.dueTime ? parseClock(b.dueTime) : null
  if (ta !== null && tb !== null && ta !== tb) return ta - tb
  if ((ta === null) !== (tb === null)) return ta === null ? 1 : -1
  if (a.priority !== b.priority) return b.priority - a.priority
  return a.order - b.order
}

/** "Bugün" view: overdue (oldest first) followed by today's tasks. Subtasks stay under their parent. */
export function todayView<T extends TaskLike>(tasks: readonly T[], today: DayKey): { overdue: T[]; today: T[] } {
  const top = tasks.filter((t) => !t.parentId)
  return {
    overdue: top
      .filter((t) => taskBucket(t, today) === 'overdue')
      .sort((a, b) => (a.dueDayKey ?? '').localeCompare(b.dueDayKey ?? '') || compareTasks(a, b)),
    today: top.filter((t) => taskBucket(t, today) === 'today').sort(compareTasks),
  }
}

/** "Yaklaşan" view: the next `days` days after today, grouped by day in order. */
export function upcomingView<T extends TaskLike>(tasks: readonly T[], today: DayKey, days = 14): { dayKey: DayKey; tasks: T[] }[] {
  const last = addDays(today, days)
  const groups = new Map<DayKey, T[]>()
  for (const t of tasks) {
    if (t.parentId || taskBucket(t, today) !== 'upcoming' || !t.dueDayKey || t.dueDayKey > last) continue
    const list = groups.get(t.dueDayKey) ?? []
    list.push(t)
    groups.set(t.dueDayKey, list)
  }
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([dayKey, list]) => ({ dayKey, tasks: list.sort(compareTasks) }))
}

/** Moves the planned block (if any) by whole days, keeping its clock time. */
export function shiftBlock(
  task: Pick<TaskLike, 'scheduledStart' | 'scheduledEnd'>,
  days: number,
): Pick<TaskRecord, 'scheduledStart' | 'scheduledEnd'> {
  if (task.scheduledStart === undefined || days === 0) return {}
  const shift = (ms: number) => {
    const d = new Date(ms)
    d.setDate(d.getDate() + days)
    return d.getTime()
  }
  return {
    scheduledStart: shift(task.scheduledStart),
    ...(task.scheduledEnd !== undefined ? { scheduledEnd: shift(task.scheduledEnd) } : {}),
  }
}

export interface CompletionPlan {
  /** The history row (`taskCompletions`) — written for every completion, recurring or not */
  completion: { dayKey: DayKey; occurrenceDayKey: DayKey; at: number }
  /** Changes to the task: a recurring task moves to its next due day, others are done */
  patch: Partial<TaskRecord>
}

/**
 * Completing a task on `doneDayKey` (PRD M04): the completion is written to the history, a recurring task jumps to its
 * next occurrence (never into the past), a task whose rule has ended — or that does not repeat — becomes done.
 */
export function planCompletion(task: TaskLike, at: number, doneDayKey: DayKey): CompletionPlan {
  const occurrenceDayKey = task.dueDayKey ?? doneDayKey
  const completion = { dayKey: doneDayKey, occurrenceDayKey, at }
  const next = task.recurrence ? dueAfterCompletion(task.recurrence, occurrenceDayKey, doneDayKey) : null
  if (!next) return { completion, patch: { status: 'done', completedAt: at } }
  return {
    completion,
    patch: {
      dueDayKey: next,
      ...shiftBlock(task, diffDays(occurrenceDayKey, next)),
    },
  }
}

/** "Ertele" (swipe left): to tomorrow — or the day after its due day when it is already in the future. */
export function planSnooze(task: Pick<TaskLike, 'dueDayKey' | 'scheduledStart' | 'scheduledEnd'>, today: DayKey): Partial<TaskRecord> {
  const base = task.dueDayKey && task.dueDayKey > today ? task.dueDayKey : today
  const next = addDays(base, 1)
  const days = task.dueDayKey ? diffDays(task.dueDayKey, next) : 0
  return { dueDayKey: next, ...shiftBlock(task, days) }
}

/** The task's clock moment on its due day (dial marker, reminder), or null without a day and time. */
export function dueMoment(task: Pick<TaskLike, 'dueDayKey' | 'dueTime' | 'scheduledStart'>, dayStartMinutes: number): number | null {
  if (task.scheduledStart !== undefined) return task.scheduledStart
  if (!task.dueDayKey || !task.dueTime) return null
  return clockMoment(task.dueDayKey, parseClock(task.dueTime), dayStartMinutes)
}

/** Subtask progress for the row ("2/5"). */
export function subtaskProgress(subtasks: readonly Pick<TaskLike, 'status'>[]): { done: number; total: number } {
  return {
    done: subtasks.filter((s) => s.status === 'done').length,
    total: subtasks.filter((s) => s.status !== 'cancelled').length,
  }
}
