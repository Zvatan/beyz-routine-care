import { describe, expect, it } from 'vitest'
import { clockMoment, parseDayKey } from '../../../core/time'
import {
  compareTasks,
  dueMoment,
  planCompletion,
  planSnooze,
  subtaskProgress,
  taskBucket,
  todayView,
  upcomingView,
  type TaskLike,
} from './tasks'

const k = (s: string) => parseDayKey(s)
const today = k('2026-12-19')
let n = 0
const task = (p: Partial<TaskLike> = {}): TaskLike => ({
  id: `t${++n}`,
  title: 'x',
  status: 'open',
  priority: 0,
  order: n,
  ...p,
})

describe('tasks: views', () => {
  it('sorts tasks into buckets', () => {
    expect(taskBucket(task({ dueDayKey: k('2026-12-18') }), today)).toBe('overdue')
    expect(taskBucket(task({ dueDayKey: today }), today)).toBe('today')
    expect(taskBucket(task({ dueDayKey: k('2026-12-20') }), today)).toBe('upcoming')
    expect(taskBucket(task(), today)).toBe('someday')
    expect(taskBucket(task({ status: 'done', dueDayKey: today }), today)).toBe('done')
  })

  it('orders a day: timed first by time, then priority, then manual order', () => {
    const a = task({ dueTime: '14:00' })
    const b = task({ dueTime: '09:30' })
    const c = task({ priority: 3 })
    const d = task({ priority: 1 })
    expect([a, c, d, b].sort(compareTasks).map((t) => t.id)).toEqual([b.id, a.id, c.id, d.id])
  })

  it('"Bugün" = overdue oldest first + today, without subtasks', () => {
    const old = task({ dueDayKey: k('2026-12-10') })
    const yesterday = task({ dueDayKey: k('2026-12-18') })
    const now = task({ dueDayKey: today })
    const sub = task({ dueDayKey: today, parentId: now.id })
    const view = todayView([yesterday, now, sub, old], today)
    expect(view.overdue.map((t) => t.id)).toEqual([old.id, yesterday.id])
    expect(view.today.map((t) => t.id)).toEqual([now.id])
  })

  it('"Yaklaşan" groups the next days', () => {
    const a = task({ dueDayKey: k('2026-12-21') })
    const b = task({ dueDayKey: k('2026-12-20') })
    const c = task({ dueDayKey: k('2026-12-21'), priority: 2 })
    const far = task({ dueDayKey: k('2027-03-01') })
    const groups = upcomingView([a, b, c, far], today)
    expect(groups.map((g) => g.dayKey)).toEqual(['2026-12-20', '2026-12-21'])
    expect(groups[1]?.tasks.map((t) => t.id)).toEqual([c.id, a.id])
  })
})

describe('tasks: completing', () => {
  const at = new Date(2026, 11, 19, 10).getTime()

  it('a one-off task becomes done and is recorded', () => {
    const plan = planCompletion(task({ dueDayKey: today }), at, today)
    expect(plan.patch).toEqual({ status: 'done', completedAt: at })
    expect(plan.completion).toEqual({
      dayKey: today,
      occurrenceDayKey: today,
      at,
    })
  })

  it('a recurring task moves to its next occurrence and keeps its planned clock time', () => {
    const start = new Date(2026, 11, 19, 14).getTime()
    const t = task({
      dueDayKey: today,
      recurrence: {
        type: 'weekdays',
        days: [1, 6],
        anchorDayKey: k('2026-12-01'),
      },
      scheduledStart: start,
      scheduledEnd: start + 3_600_000,
    })
    const plan = planCompletion(t, at, today)
    expect(plan.patch.dueDayKey).toBe('2026-12-21') // Saturday → Monday
    expect(plan.patch.scheduledStart).toBe(new Date(2026, 11, 21, 14).getTime())
    expect(plan.patch.scheduledEnd).toBe(new Date(2026, 11, 21, 15).getTime())
    expect(plan.patch.status).toBeUndefined()
  })

  it('"every month on the 31st" done in January is next due at the end of February', () => {
    const t = task({
      dueDayKey: k('2027-01-31'),
      recurrence: {
        type: 'monthDay',
        monthDay: 31,
        anchorDayKey: k('2026-12-31'),
      },
    })
    expect(planCompletion(t, at, k('2027-01-31')).patch.dueDayKey).toBe('2027-02-28')
  })

  it('"10 days after completion" counts from the day it was done', () => {
    const t = task({
      dueDayKey: k('2026-12-15'),
      recurrence: {
        type: 'afterCompletion',
        n: 10,
        anchorDayKey: k('2026-12-05'),
      },
    })
    expect(planCompletion(t, at, today).patch.dueDayKey).toBe('2026-12-29')
  })

  it('a recurring task whose rule has ended becomes done', () => {
    const t = task({
      dueDayKey: today,
      recurrence: {
        type: 'daily',
        anchorDayKey: k('2026-12-01'),
        until: today,
      },
    })
    expect(planCompletion(t, at, today).patch.status).toBe('done')
  })
})

describe('tasks: snooze, moments, subtasks', () => {
  it('snoozes to tomorrow, or one day after a future due day', () => {
    expect(planSnooze({ dueDayKey: k('2026-12-10') }, today)).toEqual({
      dueDayKey: '2026-12-20',
    })
    expect(planSnooze({}, today)).toEqual({ dueDayKey: '2026-12-20' })
    expect(planSnooze({ dueDayKey: k('2026-12-24') }, today).dueDayKey).toBe('2026-12-25')
    const start = new Date(2026, 11, 19, 9).getTime()
    expect(planSnooze({ dueDayKey: today, scheduledStart: start }, today).scheduledStart).toBe(new Date(2026, 11, 20, 9).getTime())
  })

  it('places due times in the user day (00:30 after a 04:00 start is the next night)', () => {
    expect(dueMoment({ dueDayKey: today, dueTime: '10:00' }, 240)).toBe(new Date(2026, 11, 19, 10).getTime())
    expect(dueMoment({ dueDayKey: today, dueTime: '00:30' }, 240)).toBe(clockMoment(today, 30, 240))
    expect(dueMoment({ dueDayKey: today, dueTime: '00:30' }, 240)).toBe(new Date(2026, 11, 20, 0, 30).getTime())
    expect(dueMoment({ dueDayKey: today }, 240)).toBeNull()
  })

  it('counts subtasks, ignoring cancelled ones', () => {
    expect(subtaskProgress([{ status: 'done' }, { status: 'open' }, { status: 'cancelled' }])).toEqual({ done: 1, total: 2 })
  })
})
