import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../../core/db/db'
import { formatClock, type DayKey } from '../../../core/time'
import { listRoutines, runsBetween } from '../data/repo'
import { routineClock, runProgress, runsOn } from '../domain/routines'

/** Routines of a day with their run and clock, in time order (widget and screen). */
export function useRoutinesDay(dayKey: DayKey) {
  return useLiveQuery(async () => {
    const [routines, runs, profile] = await Promise.all([listRoutines(db), runsBetween(db, dayKey, dayKey), db.profile.get('profile')])
    return routines
      .map((routine) => {
        const run = runs.find((r) => r.routineId === routine.id)
        const clock = routineClock(routine, profile?.usualSleep)
        return { routine, run, clock, time: formatClock(clock), today: runsOn(routine, dayKey), progress: runProgress(routine, run) }
      })
      .sort((a, b) => a.clock - b.clock)
  }, [dayKey])
}
