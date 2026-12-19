import { describe, expect, it } from 'vitest'
import { parseDayKey } from '../../../core/time'
import { nextStepIndex, routineClock, routineMinutes, runProgress, runsOn, type RoutineLike } from './routines'

const k = (s: string) => parseDayKey(s)
const steps = [
  { id: 'a', text: 'Su iç', durationMin: 1 },
  { id: 'b', text: 'Esneme', durationMin: 10 },
  { id: 'c', text: 'Yüz bakımı' },
]
const morning: RoutineLike = { timeOfDay: 'morning', days: [], steps }

describe('routines', () => {
  it('runs every day without chosen days, else on its weekdays', () => {
    expect(runsOn(morning, k('2026-12-19'))).toBe(true)
    expect(runsOn({ days: [1, 2, 3, 4, 5] }, k('2026-12-19'))).toBe(false) // Saturday
    expect(runsOn({ days: [6] }, k('2026-12-19'))).toBe(true)
  })

  it('takes its clock from its own time or the usual rhythm', () => {
    expect(routineClock({ timeOfDay: 'custom', time: '18:45' })).toBe(18 * 60 + 45)
    expect(routineClock(morning, { bedtime: '23:30', wake: '07:00' })).toBe(7 * 60 + 15)
    expect(routineClock({ timeOfDay: 'evening' }, { bedtime: '00:30', wake: '08:00' })).toBe(23 * 60 + 30)
    expect(routineClock({ timeOfDay: 'midday' })).toBe(12 * 60 + 30)
    expect(routineClock({ timeOfDay: 'evening' })).toBe(21 * 60)
  })

  it('adds up step durations', () => {
    expect(routineMinutes(morning)).toBe(11)
    expect(routineMinutes({ steps: [{ id: 'x', text: 'y' }] })).toBeNull()
  })

  it('measures progress against the current steps and finds where to resume', () => {
    expect(runProgress(morning, { doneStepIds: ['a', 'removed'] })).toEqual({
      done: 1,
      total: 3,
      ratio: 1 / 3,
    })
    expect(runProgress({ steps: [] })).toEqual({ done: 0, total: 0, ratio: 0 })
    expect(nextStepIndex(morning, { doneStepIds: ['a'] })).toBe(1)
    expect(nextStepIndex(morning, { doneStepIds: ['a', 'b', 'c'] })).toBe(3)
  })
})
