import { useLiveQuery } from 'dexie-react-hooks'
import { reportError } from '../../app/errorReporting'
import { checkinReminders } from '../../core/checkin/checkin'
import { db } from '../../core/db/db'
import { getSettings } from '../../core/db/repo'
import { useModuleLights } from '../../core/modules/lights'
import type { ModuleContext } from '../../core/modules/types'
import { classifyReminders, reminderStates, type ReminderView } from '../../core/reminders/engine'
import type { ReminderOccurrence } from '../../core/reminders/types'
import { toDayKey } from '../../core/time'
import { useNow } from '../../design/dial/useNow'

export interface Reminders {
  due: ReminderView[]
  missed: ReminderView[]
  hideContent: boolean
}

/**
 * The in-app reminder engine (ARCHITECTURE §13): recomputed on open, every minute, on returning to the foreground
 * (useNow) and whenever the data behind it changes (live query). Only while the app is open — never pretends otherwise.
 */
export function useReminders(): Reminders | undefined {
  const { lights, ready } = useModuleLights()
  const now = useNow().getTime()
  return useLiveQuery(async () => {
    if (!ready) return undefined
    const [settings, profile] = await Promise.all([getSettings(db), db.profile.get('profile')])
    const dayKey = toDayKey(now, settings.dayStartMinutes)
    const ctx: ModuleContext = { db, dayKey, settings, now }
    const clock = new Date(now).getHours() * 60 + new Date(now).getMinutes()
    const occurrences: ReminderOccurrence[] = await checkinReminders(db, dayKey, settings, profile, clock)
    for (const [moduleId, light] of lights) {
      if (!light.reminders) continue
      try {
        occurrences.push(...(await light.reminders(ctx)))
      } catch (e) {
        reportError(e, `reminders:${moduleId}`)
      }
    }
    const states = await reminderStates(db, occurrences.map((o) => o.id))
    return { ...classifyReminders(occurrences, states, now, settings), hideContent: settings.hideNotificationContent }
  }, [lights, ready, now])
}
