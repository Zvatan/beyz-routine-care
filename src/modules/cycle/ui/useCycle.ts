import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../../core/db/db'
import { useToday } from '../../../core/hooks/useToday'
import { loadCycle } from '../data/repo'

/** The live prediction, periods and settings as of today (recomputed on every new record — PRD M09 step 10). */
export function useCycle() {
  const { dayKey } = useToday()
  const data = useLiveQuery(() => loadCycle(db, dayKey), [dayKey])
  return data ? { ...data, today: dayKey } : undefined
}
