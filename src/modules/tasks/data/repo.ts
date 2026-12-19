import type { AppDB } from '../../../core/db/db'
import { getSettings, isLive, restoreDeleted, softDelete } from '../../../core/db/repo'
import type { ColorFamily, TaskListRecord, TaskRecord } from '../../../core/db/types'
import type { Undo } from '../../../core/nlp/types'
import { diffDays, formatClock, toDayKey, type DayKey } from '../../../core/time'
import { planCompletion, planSnooze, shiftBlock } from '../domain/tasks'

export type TaskDraft = Pick<
  TaskRecord,
  | 'title'
  | 'notes'
  | 'priority'
  | 'listId'
  | 'tags'
  | 'dueDayKey'
  | 'dueTime'
  | 'durationMin'
  | 'recurrence'
  | 'reminderOffsetMin'
  | 'parentId'
>

/** Fields a task edit may clear: `undefined` in a patch removes them. */
const CLEARABLE = [
  'notes',
  'listId',
  'dueDayKey',
  'dueTime',
  'durationMin',
  'recurrence',
  'reminderOffsetMin',
  'scheduledStart',
  'scheduledEnd',
] as const

export async function getTask(db: AppDB, id: string): Promise<TaskRecord | undefined> {
  const t = await db.tasks.get(id)
  return isLive(t) ? t : undefined
}

/** Every live task that is still open (the lists are small; views filter in memory). */
export async function openTasks(db: AppDB): Promise<TaskRecord[]> {
  return (await db.tasks.where('status').equals('open').toArray()).filter(isLive)
}

/** Live subtasks of a task, in their order. */
export async function subtasksOf(db: AppDB, parentId: string): Promise<TaskRecord[]> {
  return (await db.tasks.where('parentId').equals(parentId).toArray()).filter(isLive).sort((a, b) => a.order - b.order)
}

/** Open tasks due in an inclusive day range (calendar, planner). */
export async function tasksDueBetween(db: AppDB, from: DayKey, to: DayKey): Promise<TaskRecord[]> {
  return (await db.tasks.where('dueDayKey').between(from, to, true, true).toArray()).filter((t) => isLive(t) && t.status !== 'cancelled')
}

/** Completions (history) in an inclusive day range, newest first. */
export async function completionsBetween(db: AppDB, from: DayKey, to: DayKey) {
  const rows = await db.taskCompletions.where('dayKey').between(from, to, true, true).toArray()
  return rows.filter(isLive).sort((a, b) => b.at - a.at)
}

/** New tasks go to the end of the manual order. */
const nextOrder = () => Date.now()

export async function addTask(db: AppDB, draft: Partial<TaskDraft> & { title: string }): Promise<{ id: string; undo: Undo }> {
  const id = crypto.randomUUID()
  await db.tasks.add({
    id,
    status: 'open',
    priority: draft.priority ?? 0,
    tags: draft.tags ?? [],
    order: nextOrder(),
    ...stripUndefined({ ...draft, title: draft.title.trim() }),
  })
  return { id, undo: () => removeTaskTree(db, id).then(() => undefined) }
}

function stripUndefined<T extends object>(o: T): T {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T
}

/** Applies an edit; keys present with `undefined` clear the field (Dexie needs an explicit undefined to unset). */
export async function updateTask(
  db: AppDB,
  id: string,
  patch: Partial<TaskDraft> & Partial<Pick<TaskRecord, 'scheduledStart' | 'scheduledEnd'>>,
): Promise<void> {
  const changes: Partial<TaskRecord> = {}
  for (const [k, v] of Object.entries(patch) as [keyof typeof patch, unknown][]) {
    if (v === undefined && !(CLEARABLE as readonly string[]).includes(k)) continue
    Object.assign(changes, {
      [k]: typeof v === 'string' && k === 'title' ? v.trim() : v,
    })
  }
  await db.tasks.update(id, changes)
}

/** A snapshot of the fields a completion or snooze can change, to put them back on undo. */
function snapshot(t: TaskRecord): Partial<TaskRecord> {
  return {
    status: t.status,
    dueDayKey: t.dueDayKey,
    scheduledStart: t.scheduledStart,
    scheduledEnd: t.scheduledEnd,
    completedAt: t.completedAt,
  }
}

/**
 * Completes a task (PRD M04): the completion is written to the history (statistics), a recurring task moves to its next
 * occurrence, others become done. Undo restores the task and removes the history row.
 */
export async function completeTask(db: AppDB, id: string, now = Date.now()): Promise<{ undo: Undo; nextDue?: DayKey } | null> {
  const { dayStartMinutes } = await getSettings(db)
  return db.transaction('rw', db.tasks, db.taskCompletions, async () => {
    const task = await getTask(db, id)
    if (!task || task.status !== 'open') return null
    const plan = planCompletion(task, now, toDayKey(now, dayStartMinutes))
    const completionId = crypto.randomUUID()
    await db.taskCompletions.add({
      id: completionId,
      taskId: id,
      ...plan.completion,
    })
    const before = snapshot(task)
    await db.tasks.update(id, plan.patch)
    const undo: Undo = async () => {
      await db.transaction('rw', db.tasks, db.taskCompletions, async () => {
        await db.tasks.update(id, before)
        await softDelete(db.taskCompletions, completionId)
      })
    }
    return {
      undo,
      nextDue: plan.patch.status ? undefined : plan.patch.dueDayKey,
    }
  })
}

/** Reopens a finished one-off task (from the "Tamamlanan" view). */
export async function reopenTask(db: AppDB, id: string): Promise<void> {
  await db.tasks.update(id, { status: 'open', completedAt: undefined })
}

/** "Ertele": to tomorrow; undo puts the day (and planned block) back. */
export async function snoozeTask(db: AppDB, id: string, today: DayKey): Promise<{ undo: Undo; to: DayKey } | null> {
  const task = await getTask(db, id)
  if (!task) return null
  const patch = planSnooze(task, today)
  const before = snapshot(task)
  await db.tasks.update(id, patch)
  return {
    undo: () => db.tasks.update(id, before).then(() => undefined),
    to: patch.dueDayKey as DayKey,
  }
}

/** Soft-deletes a task with its subtasks; the undo restores exactly those rows. */
export async function removeTaskTree(db: AppDB, id: string): Promise<Undo> {
  const ids = [id, ...(await subtasksOf(db, id)).map((s) => s.id)]
  await db.transaction('rw', db.tasks, async () => {
    for (const x of ids) await softDelete(db.tasks, x)
  })
  return () =>
    db.transaction('rw', db.tasks, async () => {
      for (const x of ids) await restoreDeleted(db.tasks, x)
    })
}

/**
 * Planner time-blocking (PRD M03 acceptance): dropping a task at 14:00 sets `scheduledStart`, and the due day and time
 * follow, so the calendar and the dial show it at the same hour.
 */
export async function scheduleTask(db: AppDB, id: string, start: number, end: number): Promise<Undo> {
  const task = await getTask(db, id)
  const { dayStartMinutes } = await getSettings(db)
  const before = task
    ? {
        dueDayKey: task.dueDayKey,
        dueTime: task.dueTime,
        durationMin: task.durationMin,
        scheduledStart: task.scheduledStart,
        scheduledEnd: task.scheduledEnd,
      }
    : null
  const d = new Date(start)
  await db.tasks.update(id, {
    scheduledStart: start,
    scheduledEnd: end,
    dueDayKey: toDayKey(start, dayStartMinutes),
    dueTime: formatClock(d.getHours() * 60 + d.getMinutes()),
    durationMin: Math.max(5, Math.round((end - start) / 60_000)),
  })
  return async () => {
    if (before) await db.tasks.update(id, before)
  }
}

/** Back to the tray: keeps the day, drops the hour. */
export async function unscheduleTask(db: AppDB, id: string): Promise<void> {
  await db.tasks.update(id, {
    scheduledStart: undefined,
    scheduledEnd: undefined,
    dueTime: undefined,
  })
}

/** Moves a task to another day (week view drag), keeping a planned block's clock time. */
export async function moveTaskToDay(db: AppDB, id: string, dayKey: DayKey): Promise<Undo> {
  const task = await getTask(db, id)
  if (!task) return async () => {}
  const before = snapshot(task)
  const days = task.dueDayKey ? diffDays(task.dueDayKey, dayKey) : 0
  await db.tasks.update(id, { dueDayKey: dayKey, ...shiftBlock(task, days) })
  return () => db.tasks.update(id, before).then(() => undefined)
}

export async function addSubtask(db: AppDB, parentId: string, title: string): Promise<string> {
  const id = crypto.randomUUID()
  await db.tasks.add({
    id,
    title: title.trim(),
    status: 'open',
    priority: 0,
    tags: [],
    order: nextOrder(),
    parentId,
  })
  return id
}

export async function toggleSubtask(db: AppDB, id: string, done: boolean, now = Date.now()): Promise<void> {
  await db.tasks.update(id, done ? { status: 'done', completedAt: now } : { status: 'open', completedAt: undefined })
}

// ---------- lists ----------

export async function listLists(db: AppDB): Promise<TaskListRecord[]> {
  return (await db.taskLists.toArray()).filter((l) => isLive(l) && !l.archived).sort((a, b) => a.order - b.order)
}

export async function saveList(db: AppDB, list: { id?: string; name: string; family: ColorFamily }): Promise<string> {
  if (list.id) {
    await db.taskLists.update(list.id, {
      name: list.name.trim(),
      family: list.family,
    })
    return list.id
  }
  const id = crypto.randomUUID()
  const order = (await db.taskLists.count()) + 1
  await db.taskLists.add({
    id,
    name: list.name.trim(),
    family: list.family,
    order,
    archived: false,
  })
  return id
}

/** Deleting a list keeps its tasks (they move to the inbox); undo restores both. */
export async function removeList(db: AppDB, id: string): Promise<Undo> {
  const tasks = (await db.tasks.where('listId').equals(id).toArray()).filter(isLive)
  await db.transaction('rw', db.taskLists, db.tasks, async () => {
    await softDelete(db.taskLists, id)
    for (const t of tasks) await db.tasks.update(t.id, { listId: undefined })
  })
  return () =>
    db.transaction('rw', db.taskLists, db.tasks, async () => {
      await restoreDeleted(db.taskLists, id)
      for (const t of tasks) await db.tasks.update(t.id, { listId: id })
    })
}

/** Recently finished one-off tasks and completions of recurring ones ("Tamamlanan" view). */
export async function recentlyDone(db: AppDB, limit = 50) {
  const rows = (
    await db.taskCompletions
      .orderBy('dayKey')
      .reverse()
      .limit(limit * 2)
      .toArray()
  )
    .filter(isLive)
    .sort((a, b) => b.at - a.at)
    .slice(0, limit)
  const tasks = await db.tasks.bulkGet([...new Set(rows.map((r) => r.taskId))])
  const byId = new Map(tasks.filter(isLive).map((t) => [t.id, t] as const))
  return rows.flatMap((r) => {
    const task = byId.get(r.taskId)
    return task ? [{ completion: r, task }] : []
  })
}
