import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { reportError } from '../../app/errorReporting'
import { db } from '../../core/db/db'
import { getSettings } from '../../core/db/repo'
import { useModuleLights } from '../../core/modules/lights'
import type { AgendaItem, DayMark, ModuleContext, ModuleId } from '../../core/modules/types'
import type { DayKey } from '../../core/time'

/** Everything placed in time by the enabled modules for an inclusive day range (week and day views). */
export function useAgenda(from: DayKey, to: DayKey): AgendaItem[] | undefined {
  const { lights } = useModuleLights()
  return useLiveQuery(async () => {
    const ctx: ModuleContext = { db, dayKey: from, settings: await getSettings(db), now: Date.now() }
    const items: AgendaItem[] = []
    for (const [moduleId, light] of lights) {
      if (!light.agenda) continue
      try {
        items.push(...(await light.agenda(ctx, from, to)))
      } catch (e) {
        reportError(e, `agenda:${moduleId}`)
      }
    }
    return items
  }, [lights, from, to])
}

/** Which modules have records on which days (month view dots), for the visible layers only. */
export function useCalendarDots(from: DayKey, to: DayKey, hidden: ReadonlySet<ModuleId>): Map<DayKey, ModuleId[]> | undefined {
  const { lights } = useModuleLights()
  return useLiveQuery(async () => {
    const ctx: ModuleContext = { db, dayKey: from, settings: await getSettings(db), now: Date.now() }
    const out = new Map<DayKey, ModuleId[]>()
    for (const [moduleId, light] of lights) {
      if (!light.calendarDays || hidden.has(moduleId)) continue
      try {
        for (const day of await light.calendarDays(ctx, from, to)) out.set(day, [...(out.get(day) ?? []), moduleId])
      } catch (e) {
        reportError(e, `calendar:${moduleId}`)
      }
    }
    return out
  }, [lights, from, to, [...hidden].join(',')])
}

/** Days in the cycle colour language (month view), from the modules that draw them and whose layer is visible. */
export function useDayMarks(from: DayKey, to: DayKey, hidden: ReadonlySet<ModuleId>): Map<DayKey, DayMark> | undefined {
  const { lights } = useModuleLights()
  return useLiveQuery(async () => {
    const ctx: ModuleContext = { db, dayKey: from, settings: await getSettings(db), now: Date.now() }
    const out = new Map<DayKey, DayMark>()
    for (const [moduleId, light] of lights) {
      if (!light.dayMarks || hidden.has(moduleId)) continue
      try {
        for (const [day, mark] of await light.dayMarks(ctx, from, to)) out.set(day, mark)
      } catch (e) {
        reportError(e, `daymarks:${moduleId}`)
      }
    }
    return out
  }, [lights, from, to, [...hidden].join(',')])
}

const LAYERS_KEY = 'beyz:calendarHidden'

function readHidden(): Set<ModuleId> {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(LAYERS_KEY) ?? '[]')
    return new Set(Array.isArray(v) ? (v.filter((x) => typeof x === 'string') as ModuleId[]) : [])
  } catch {
    return new Set()
  }
}

/** Month-view layers switched off — a per-device view preference in localStorage (never user data). */
export function useHiddenLayers(): [ReadonlySet<ModuleId>, (id: ModuleId) => void] {
  const [hidden, setHidden] = useState(readHidden)
  function toggle(id: ModuleId) {
    setHidden((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      try {
        localStorage.setItem(LAYERS_KEY, JSON.stringify([...next]))
      } catch {
        // storage unavailable: the choice lasts for this visit
      }
      return next
    })
  }
  return [hidden, toggle]
}
