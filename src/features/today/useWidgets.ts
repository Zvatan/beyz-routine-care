import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useMemo } from 'react'
import { reportError } from '../../app/errorReporting'
import { getLayout, resolveLayout, saveLayout, type AvailableWidget, type WidgetSlot } from '../../core/dashboard/layout'
import { db } from '../../core/db/db'
import { useModuleLights } from '../../core/modules/lights'
import type { LazyComponent, WidgetProps } from '../../core/modules/types'

export interface Widgets {
  visible: WidgetSlot[]
  available: AvailableWidget[]
  components: ReadonlyMap<string, LazyComponent<WidgetProps>>
}

/** Today's widget layout, resolved against the enabled modules; a newly enabled module's widget is placed once. */
export function useWidgets(): Widgets | undefined {
  const { lights, ready } = useModuleLights()
  const stored = useLiveQuery(async () => (await getLayout(db)) ?? null, [])
  const { available, components } = useMemo(() => {
    const available: AvailableWidget[] = []
    const components = new Map<string, LazyComponent<WidgetProps>>()
    for (const [moduleId, light] of lights) {
      for (const w of light.widgets ?? []) {
        available.push({ type: w.type, moduleId, sizes: w.sizes, defaultSize: w.defaultSize })
        components.set(w.type, w.component)
      }
    }
    return { available, components }
  }, [lights])
  const resolved = useMemo(() => (ready && stored !== undefined ? resolveLayout(stored ?? undefined, available) : undefined), [ready, stored, available])

  useEffect(() => {
    if (resolved?.toPlace.length) saveLayout(db, [...resolved.visible, ...resolved.toPlace]).catch((e: unknown) => reportError(e, 'layout.place'))
  }, [resolved])

  return resolved ? { visible: [...resolved.visible, ...resolved.toPlace], available, components } : undefined
}
