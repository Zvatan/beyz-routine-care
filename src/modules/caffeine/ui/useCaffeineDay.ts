import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect } from 'react'
import { db } from '../../../core/db/db'
import { useSettings } from '../../../core/hooks/useToday'
import { dayKeyToDate, parseClock, type DayKey } from '../../../core/time'
import { dayLogs, ensureDrinks, listDrinks } from '../data/repo'
import { caffeineRemaining, dayTotalMg, lateMg } from '../domain/caffeine'

const HOUR = 3_600_000

/** Bedtime of the user's day: a bedtime earlier than the day start (00:30 with 04:00) is after midnight. */
export function bedtimeAt(dayKey: DayKey, bedtime: string, dayStartMinutes: number): number {
  const d = dayKeyToDate(dayKey)
  const m = parseClock(bedtime)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + (m < dayStartMinutes ? 1 : 0), 0, m).getTime()
}

/** Everything the caffeine screens show for one day, computed from the logs (X05). */
export function useCaffeineDay(dayKey: DayKey, now: number) {
  const settings = useSettings()
  // Seeding writes, and live queries are read-only: seed outside, the query below picks the rows up
  useEffect(() => {
    void ensureDrinks(db)
  }, [])
  const data = useLiveQuery(async () => {
    const [logs, drinks, profile] = await Promise.all([dayLogs(db, dayKey), listDrinks(db), db.profile.get('profile')])
    return { logs, drinks, bedtime: profile?.usualSleep?.bedtime ?? '23:00', pregnant: profile?.specialStatus === 'pregnant' }
  }, [dayKey])
  if (!data) return null
  const { halfLifeHours, cutoffHoursBeforeBed } = settings.caffeine
  const bed = bedtimeAt(dayKey, data.bedtime, settings.dayStartMinutes)
  const cutoff = bed - cutoffHoursBeforeBed * HOUR
  const doses = data.logs.map((l) => ({ at: l.at, mg: l.mg }))
  return {
    ...data,
    doses,
    total: dayTotalMg(doses),
    // EFSA 2015 [R4]: 200 mg/day in pregnancy
    limit: data.pregnant ? Math.min(200, settings.caffeine.dailyLimitMg) : settings.caffeine.dailyLimitMg,
    remainingNow: Math.round(caffeineRemaining(doses, now, halfLifeHours)),
    atBedtime: Math.round(caffeineRemaining(doses, bed, halfLifeHours)),
    late: lateMg(doses, cutoff),
    bed,
    cutoff,
    halfLifeHours,
  }
}
