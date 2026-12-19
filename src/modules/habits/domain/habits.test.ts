import { describe, expect, it } from 'vitest'
import { parseDayKey, type DayKey } from '../../../core/time'
import {
  consistency,
  currentPeriod,
  dayStatus,
  habitPeriods,
  isScheduledDay,
  periodBounds,
  streak,
  targetOn,
  type DayFlags,
  type HabitDayValue,
  type HabitInput,
  type HabitLike,
} from './habits'

const k = (s: string) => parseDayKey(s)
const daily: HabitLike = {
  kind: 'boolean',
  target: 1,
  frequency: { type: 'daily' },
  startDayKey: k('2026-12-01'),
}

function input(habit: HabitLike, done: Record<string, number | 'skip'>, flags: Record<string, Partial<DayFlags>> = {}): HabitInput {
  const values = new Map<DayKey, HabitDayValue>()
  for (const [d, v] of Object.entries(done)) values.set(k(d), v === 'skip' ? { value: 0, skipped: true } : { value: v, skipped: false })
  const f = new Map<DayKey, DayFlags>()
  for (const [d, v] of Object.entries(flags)) f.set(k(d), { hardDay: false, sick: false, restDay: false, ...v })
  return { habit, values, flags: f, weekStartsOn: 1 }
}

describe('habits: days and targets', () => {
  it('halves count and duration targets on hard or sick days, never yes/no ones', () => {
    const count: HabitLike = { ...daily, kind: 'count', target: 8 }
    expect(targetOn(count)).toBe(8)
    expect(targetOn(count, { hardDay: true, sick: false, restDay: false })).toBe(4)
    expect(targetOn({ kind: 'duration', target: 25 }, { hardDay: false, sick: true, restDay: false })).toBe(13)
    expect(targetOn(count, { hardDay: false, sick: false, restDay: true })).toBe(8)
    expect(targetOn(daily, { hardDay: true, sick: false, restDay: false })).toBe(1)
  })

  it('knows scheduled days per frequency', () => {
    const weekdays: HabitLike = {
      ...daily,
      frequency: { type: 'weekdays', days: [1, 3] },
    }
    expect(isScheduledDay(weekdays, k('2026-12-14'))).toBe(true) // Monday
    expect(isScheduledDay(weekdays, k('2026-12-15'))).toBe(false)
    const everyTwo: HabitLike = {
      ...daily,
      frequency: { type: 'everyNDays', n: 2 },
    }
    expect(isScheduledDay(everyTwo, k('2026-12-03'))).toBe(true)
    expect(isScheduledDay(everyTwo, k('2026-12-04'))).toBe(false)
    expect(isScheduledDay(daily, k('2026-11-30'))).toBe(false) // before the start
  })

  it('reports day states', () => {
    const count: HabitLike = { ...daily, kind: 'count', target: 8 }
    const i = input(
      count,
      {
        '2026-12-10': 8,
        '2026-12-11': 3,
        '2026-12-12': 'skip',
        '2026-12-14': 4,
      },
      { '2026-12-13': { restDay: true }, '2026-12-14': { hardDay: true } },
    )
    expect(dayStatus(i, k('2026-12-10'))).toBe('done')
    expect(dayStatus(i, k('2026-12-11'))).toBe('partial')
    expect(dayStatus(i, k('2026-12-12'))).toBe('skipped')
    expect(dayStatus(i, k('2026-12-13'))).toBe('protected')
    expect(dayStatus(i, k('2026-12-14'))).toBe('done') // 4 of the halved target
    expect(dayStatus(i, k('2026-12-15'))).toBe('none')
  })
})

describe('habits: periods and flexible streaks (X10)', () => {
  it('3 times a week: Monday–Wednesday makes the week a success (PRD M06 acceptance)', () => {
    const h: HabitLike = {
      ...daily,
      frequency: { type: 'timesPerWeek', times: 3 },
    }
    const i = input(h, { '2026-12-14': 1, '2026-12-15': 1, '2026-12-16': 1 })
    const p = currentPeriod(i, k('2026-12-16'))
    expect(p).toMatchObject({
      start: '2026-12-14',
      end: '2026-12-20',
      required: 3,
      done: 3,
      status: 'success',
    })
    expect(streak(i, k('2026-12-16'))).toBe(1)
  })

  it('an open period never breaks the streak', () => {
    const h: HabitLike = {
      ...daily,
      frequency: { type: 'timesPerWeek', times: 3 },
    }
    const i = input(h, {
      '2026-12-01': 1,
      '2026-12-02': 1,
      '2026-12-03': 1,
      '2026-12-08': 1,
      '2026-12-09': 1,
      '2026-12-10': 1,
    })
    // Week of 14 Dec is open with nothing done yet
    expect(currentPeriod(i, k('2026-12-15')).status).toBe('open')
    expect(streak(i, k('2026-12-15'))).toBe(2)
  })

  it('a hard day with the habit not done keeps the streak (PRD M06 acceptance)', () => {
    const i = input(daily, { '2026-12-10': 1, '2026-12-11': 1, '2026-12-13': 1 }, { '2026-12-12': { hardDay: true } })
    expect(streak(i, k('2026-12-13'))).toBe(3)
    // Without the flag the missed day breaks it
    const plain = input(daily, {
      '2026-12-10': 1,
      '2026-12-11': 1,
      '2026-12-13': 1,
    })
    expect(streak(plain, k('2026-12-13'))).toBe(1)
  })

  it('a skipped day ("İzin günü") keeps the streak too', () => {
    const i = input(daily, {
      '2026-12-10': 1,
      '2026-12-11': 'skip',
      '2026-12-12': 1,
    })
    expect(streak(i, k('2026-12-12'))).toBe(2)
  })

  it('today not done yet does not break the streak', () => {
    const i = input(daily, { '2026-12-17': 1, '2026-12-18': 1 })
    expect(streak(i, k('2026-12-19'))).toBe(2)
  })

  it('weekday habits only look at their days', () => {
    const h: HabitLike = {
      ...daily,
      frequency: { type: 'weekdays', days: [1, 3, 5] },
    }
    // Mon 7, Wed 9, Fri 11, Mon 14 done; Tue/Thu are not scheduled
    const i = input(h, {
      '2026-12-07': 1,
      '2026-12-09': 1,
      '2026-12-11': 1,
      '2026-12-14': 1,
    })
    expect(streak(i, k('2026-12-15'))).toBe(4)
    expect(habitPeriods(i, k('2026-12-07'), k('2026-12-13'), k('2026-12-15'))).toHaveLength(3)
  })

  it('protected days lower what a week asks for', () => {
    const h: HabitLike = {
      ...daily,
      frequency: { type: 'timesPerWeek', times: 3 },
    }
    const i = input(h, { '2026-12-07': 1, '2026-12-08': 1 }, { '2026-12-10': { sick: true } })
    const [week] = habitPeriods(i, k('2026-12-07'), k('2026-12-13'), k('2026-12-19'))
    expect(week).toMatchObject({ required: 2, done: 2, status: 'success' })
  })

  it('monthly periods use calendar months; a habit started mid-month asks for its share', () => {
    const h: HabitLike = {
      ...daily,
      frequency: { type: 'timesPerMonth', times: 4 },
      startDayKey: k('2026-11-16'),
    }
    expect(periodBounds(h, k('2026-02-10'))).toEqual({
      start: '2026-02-01',
      end: '2026-02-28',
    })
    const i = input(h, { '2026-11-20': 1, '2026-11-25': 1 })
    const [nov] = habitPeriods(i, k('2026-11-01'), k('2026-11-30'), k('2026-12-19'))
    expect(nov).toMatchObject({ required: 2, done: 2, status: 'success' })
  })
})

describe('habits: consistency (main figure)', () => {
  it('is successful periods over counted periods in the last 30 days', () => {
    // 1–19 December: done on 15 days, 2 protected, 2 missed; today (19th) done
    const done: Record<string, number> = {}
    for (let d = 1; d <= 19; d++) if (![5, 6, 9, 10].includes(d)) done[`2026-12-${String(d).padStart(2, '0')}`] = 1
    const i = input(daily, done, {
      '2026-12-09': { hardDay: true },
      '2026-12-10': { restDay: true },
    })
    expect(consistency(i, k('2026-12-19'))).toBeCloseTo(15 / 17)
  })

  it('is null before anything counts', () => {
    const i = input({ ...daily, startDayKey: k('2026-12-19') }, {})
    expect(consistency(i, k('2026-12-19'))).toBeNull()
  })

  it('leaves today out until it is done', () => {
    const i = input(daily, { '2026-12-18': 1 })
    expect(consistency({ ...i, habit: { ...daily, startDayKey: k('2026-12-18') } }, k('2026-12-19'))).toBe(1)
  })
})
