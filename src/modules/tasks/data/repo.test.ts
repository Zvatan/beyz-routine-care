import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { AppDB } from '../../../core/db/db'
import { parseDayKey } from '../../../core/time'
import { openTestDb } from '../../../test/db'
import {
  addSubtask,
  addTask,
  completeTask,
  completionsBetween,
  getTask,
  listLists,
  moveTaskToDay,
  openTasks,
  recentlyDone,
  removeList,
  removeTaskTree,
  saveList,
  scheduleTask,
  snoozeTask,
  subtasksOf,
  tasksDueBetween,
  toggleSubtask,
  unscheduleTask,
  updateTask,
} from './repo'

const k = (s: string) => parseDayKey(s)
const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m).getTime()
let db: AppDB

beforeEach(async () => {
  db = await openTestDb()
})
afterEach(() => db.close())

describe('tasks repository', () => {
  it('adds, edits (clearing fields) and undoes an add', async () => {
    const { id, undo } = await addTask(db, { title: '  Fatura öde ', dueDayKey: k('2026-12-19'), dueTime: '18:00' })
    expect(await getTask(db, id)).toMatchObject({ title: 'Fatura öde', status: 'open', priority: 0, tags: [] })
    await updateTask(db, id, { dueTime: undefined, priority: 2, tags: ['ev'] })
    expect(await getTask(db, id)).toMatchObject({ priority: 2, tags: ['ev'] })
    expect((await getTask(db, id))?.dueTime).toBeUndefined()
    await undo()
    expect(await getTask(db, id)).toBeUndefined()
  })

  it('completes a one-off task into the history and undoes it', async () => {
    const { id } = await addTask(db, { title: 'Kargo', dueDayKey: k('2026-12-19') })
    const r = await completeTask(db, id, at(19, 10))
    expect(r?.nextDue).toBeUndefined()
    expect(await getTask(db, id)).toMatchObject({ status: 'done' })
    expect(await completionsBetween(db, k('2026-12-19'), k('2026-12-19'))).toHaveLength(1)
    await r?.undo()
    expect(await getTask(db, id)).toMatchObject({ status: 'open' })
    expect(await completionsBetween(db, k('2026-12-19'), k('2026-12-19'))).toHaveLength(0)
    expect(await completeTask(db, 'missing')).toBeNull()
  })

  it('moves a recurring task on and keeps every completion for statistics (PRD M04 acceptance)', async () => {
    const { id } = await addTask(db, {
      title: 'Kira',
      dueDayKey: k('2026-12-31'),
      recurrence: { type: 'monthDay', monthDay: 31, anchorDayKey: k('2026-12-31') },
    })
    const r = await completeTask(db, id, new Date(2026, 11, 31, 10).getTime())
    expect(r?.nextDue).toBe('2027-01-31')
    await completeTask(db, id, new Date(2027, 0, 31, 10).getTime())
    expect(await getTask(db, id)).toMatchObject({ status: 'open', dueDayKey: '2027-02-28' })
    expect(await completionsBetween(db, k('2026-12-01'), k('2027-02-28'))).toHaveLength(2)
    expect((await recentlyDone(db)).map((x) => x.task.id)).toEqual([id, id])
  })

  it('snoozes to tomorrow with undo', async () => {
    const { id } = await addTask(db, { title: 'Ara', dueDayKey: k('2026-12-17') })
    const r = await snoozeTask(db, id, k('2026-12-19'))
    expect(r?.to).toBe('2026-12-20')
    await r?.undo()
    expect((await getTask(db, id))?.dueDayKey).toBe('2026-12-17')
  })

  it('schedules from the planner: the due day and time follow the block (PRD M03 acceptance)', async () => {
    const { id } = await addTask(db, { title: 'Rapor', dueDayKey: k('2026-12-19') })
    const undo = await scheduleTask(db, id, at(19, 14), at(19, 14, 45))
    expect(await getTask(db, id)).toMatchObject({ scheduledStart: at(19, 14), scheduledEnd: at(19, 14, 45), dueDayKey: '2026-12-19', dueTime: '14:00', durationMin: 45 })
    await moveTaskToDay(db, id, k('2026-12-21'))
    expect(await getTask(db, id)).toMatchObject({ dueDayKey: '2026-12-21', scheduledStart: at(21, 14) })
    await unscheduleTask(db, id)
    expect((await getTask(db, id))?.scheduledStart).toBeUndefined()
    await undo()
    expect((await getTask(db, id))?.dueTime).toBeUndefined()
  })

  it('handles subtasks and deletes a task with them, restorable', async () => {
    const { id } = await addTask(db, { title: 'Taşınma' })
    const sub = await addSubtask(db, id, 'Kolileri al')
    await toggleSubtask(db, sub, true)
    expect((await subtasksOf(db, id)).map((s) => s.status)).toEqual(['done'])
    const undo = await removeTaskTree(db, id)
    expect(await getTask(db, id)).toBeUndefined()
    expect(await subtasksOf(db, id)).toHaveLength(0)
    await undo()
    expect(await subtasksOf(db, id)).toHaveLength(1)
    expect((await openTasks(db)).map((t) => t.id)).toContain(id)
  })

  it('lists: deleting one moves its tasks to the inbox; undo puts both back', async () => {
    const listId = await saveList(db, { name: 'Ev', family: 'sage' })
    const { id } = await addTask(db, { title: 'Çamaşır', listId, dueDayKey: k('2026-12-19') })
    expect((await listLists(db)).map((l) => l.name)).toEqual(['Ev'])
    const undo = await removeList(db, listId)
    expect(await listLists(db)).toHaveLength(0)
    expect((await getTask(db, id))?.listId).toBeUndefined()
    await undo()
    expect((await getTask(db, id))?.listId).toBe(listId)
    expect(await tasksDueBetween(db, k('2026-12-19'), k('2026-12-19'))).toHaveLength(1)
  })
})
