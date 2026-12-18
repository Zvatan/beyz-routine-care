import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { db } from '../db/db'
import { mergeSettings } from '../db/repo'
import type { SettingsRecord } from '../db/types'
import { toDayKey, type DayKey } from '../time'

/** Current time refreshed every minute and when the app comes back to the foreground. */
export function useClock(): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const tick = () => setNow(Date.now())
    const timer = setInterval(tick, 60_000)
    const onVisible = () => document.visibilityState === 'visible' && tick()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])
  return now
}

export function useSettings(): SettingsRecord {
  const stored = useLiveQuery(() => db.settings.get('settings'), [])
  return mergeSettings(stored)
}

/** The user's day (day start aware: 03:30 still belongs to yesterday with a 04:00 start). */
export function useToday(): { dayKey: DayKey; now: number; settings: SettingsRecord } {
  const settings = useSettings()
  const now = useClock()
  return { dayKey: toDayKey(now, settings.dayStartMinutes), now, settings }
}
