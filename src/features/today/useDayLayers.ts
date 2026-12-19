import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../core/db/db'
import { getSettings } from '../../core/db/repo'
import { useModuleLights } from '../../core/modules/lights'
import type { CycleBand, ModuleContext, TimelineItem } from '../../core/modules/types'
import type { DayKey } from '../../core/time'
import { hoursToMask, type DialMarker } from '../../design/dial/markers'
import { sleptHours } from '../../design/dial/petals'
import { reportError } from '../../app/errorReporting'

export interface DialLayers {
  sleptMask: number
  markers: DialMarker[]
  water: { ml: number; goalMl: number } | null
  /** Sentences for the accessible summary, in registry order */
  summaries: string[]
  /** A sleep session is running (it reaches up to now) */
  sleeping: boolean
  /** The outer cycle band (M09) */
  cycle: CycleBand | null
}

const clockMinutes = (at: number) => {
  const d = new Date(at)
  return d.getHours() * 60 + d.getMinutes()
}

/**
 * Runs the enabled modules' dial providers inside one live query: any write to their tables redraws the flower.
 * A failing provider is skipped (and logged) so one module never blanks the dial.
 */
export function useDialLayers(dayKey: DayKey, now: number): DialLayers | undefined {
  const { lights } = useModuleLights()
  return useLiveQuery(async () => {
    const ctx: ModuleContext = { db, dayKey, settings: await getSettings(db), now }
    const layers: DialLayers = { sleptMask: 0, markers: [], water: null, summaries: [], sleeping: false, cycle: null }
    const sleep: { start: number; end: number }[] = []
    for (const [moduleId, light] of lights) {
      if (!light.dial) continue
      try {
        const data = await light.dial(ctx)
        if (data.sleep) sleep.push(...data.sleep)
        if (data.markers) layers.markers.push(...data.markers.map((m) => ({ minutes: clockMinutes(m.at), kind: m.kind })))
        if (data.water) layers.water = data.water
        if (data.cycle) layers.cycle = data.cycle
        if (data.summary) layers.summaries.push(data.summary)
      } catch (e) {
        reportError(e, `dial:${moduleId}`)
      }
    }
    layers.sleptMask = hoursToMask(sleptHours(sleep))
    layers.sleeping = sleep.some((s) => s.end >= now)
    return layers
  }, [lights, dayKey, now])
}

/** The day's records from every enabled module, in time order (PRD X03). */
export function useTimeline(dayKey: DayKey, now: number): TimelineItem[] | undefined {
  const { lights } = useModuleLights()
  return useLiveQuery(async () => {
    const ctx: ModuleContext = { db, dayKey, settings: await getSettings(db), now }
    const items: TimelineItem[] = []
    for (const [moduleId, light] of lights) {
      if (!light.timeline) continue
      try {
        items.push(...(await light.timeline(ctx)))
      } catch (e) {
        reportError(e, `timeline:${moduleId}`)
      }
    }
    return items.sort((a, b) => a.at - b.at)
  }, [lights, dayKey, now])
}
