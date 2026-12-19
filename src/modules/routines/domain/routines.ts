import type { ColorFamily, ProfileRecord, RoutineRecord, RoutineRunRecord } from '../../../core/db/types'
import { parseClock, weekday, type DayKey } from '../../../core/time'

/** Routine logic (PRD M05): which days it runs, when, and how far today's run got. Pure. */

/** Each time of day has its colour (DESIGN_SYSTEM 2.1 "cıvıl cıvıl"): morning sun, midday sky, evening lavender. */
export const TIME_FAMILY: Record<RoutineRecord['timeOfDay'], ColorFamily> = {
  morning: 'sun',
  midday: 'sky',
  evening: 'lavender',
  custom: 'sage',
}

export type RoutineLike = Pick<RoutineRecord, 'timeOfDay' | 'time' | 'days' | 'steps'>

/** Default clock of a time-of-day routine when the profile has no rhythm yet. */
const DEFAULT_CLOCK = {
  morning: 7 * 60 + 30,
  midday: 12 * 60 + 30,
  evening: 21 * 60,
} as const

/** Whether the routine runs on this day: its weekdays (0 = Sunday), or every day when none are chosen. */
export function runsOn(routine: Pick<RoutineLike, 'days'>, dayKey: DayKey): boolean {
  return routine.days.length === 0 || routine.days.includes(weekday(dayKey))
}

/**
 * Minutes after midnight the routine is planned for: its own time, else derived from the usual rhythm — morning
 * 15 minutes after waking, evening an hour before bed (PRD M05 time of day).
 */
export function routineClock(routine: Pick<RoutineLike, 'timeOfDay' | 'time'>, usualSleep?: ProfileRecord['usualSleep']): number {
  if (routine.time) return parseClock(routine.time)
  if (routine.timeOfDay === 'morning' && usualSleep) return (parseClock(usualSleep.wake) + 15) % 1440
  if (routine.timeOfDay === 'evening' && usualSleep) return (parseClock(usualSleep.bedtime) - 60 + 1440) % 1440
  return routine.timeOfDay === 'custom' ? DEFAULT_CLOCK.morning : DEFAULT_CLOCK[routine.timeOfDay]
}

/** Total minutes of the steps that have a duration (null when none has). */
export function routineMinutes(routine: Pick<RoutineLike, 'steps'>): number | null {
  const timed = routine.steps.filter((s) => s.durationMin)
  return timed.length ? timed.reduce((sum, s) => sum + (s.durationMin ?? 0), 0) : null
}

/** Today's progress: steps done out of the steps that still exist in the routine. */
export function runProgress(
  routine: Pick<RoutineLike, 'steps'>,
  run?: Pick<RoutineRunRecord, 'doneStepIds'>,
): { done: number; total: number; ratio: number } {
  const ids = new Set(routine.steps.map((s) => s.id))
  const done = (run?.doneStepIds ?? []).filter((id) => ids.has(id)).length
  const total = routine.steps.length
  return { done, total, ratio: total ? done / total : 0 }
}

/** The first step not done yet — where run mode starts (or resumes). */
export function nextStepIndex(routine: Pick<RoutineLike, 'steps'>, run?: Pick<RoutineRunRecord, 'doneStepIds'>): number {
  const done = new Set(run?.doneStepIds ?? [])
  const i = routine.steps.findIndex((s) => !done.has(s.id))
  return i < 0 ? routine.steps.length : i
}
