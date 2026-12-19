import { useLiveQuery } from 'dexie-react-hooks'
import { Suspense, useEffect, useState, type ReactNode } from 'react'
import { db } from '../core/db/db'
import { ModuleLightsContext, useModuleLights, useModuleSheetStore, type LoadedModules } from '../core/modules/lights'
import { MODULE_IDS } from '../core/modules/registry'
import { getEnabledModuleIds } from '../core/modules/repo'
import type { ModuleId, ModuleLight } from '../core/modules/types'
import { reportError } from './errorReporting'

/**
 * Light chunks of the modules built so far (ARCHITECTURE §5). Only enabled modules are loaded; the app layer is the one
 * place allowed to import module code, so features reach modules through the context below.
 */
const LOADERS: Partial<Record<ModuleId, () => Promise<ModuleLight>>> = {
  water: () => import('../modules/water/light').then((m) => m.light),
  sleep: () => import('../modules/sleep/light').then((m) => m.light),
  mood: () => import('../modules/mood/light').then((m) => m.light),
  caffeine: () => import('../modules/caffeine/light').then((m) => m.light),
  cycle: () => import('../modules/cycle/light').then((m) => m.light),
  tasks: () => import('../modules/tasks/light').then((m) => m.light),
  planner: () => import('../modules/planner/light').then((m) => m.light),
  routines: () => import('../modules/routines/light').then((m) => m.light),
  habits: () => import('../modules/habits/light').then((m) => m.light),
}

async function loadLights(ids: readonly ModuleId[]): Promise<Map<ModuleId, ModuleLight>> {
  const entries = await Promise.all(
    ids.map(async (id) => {
      const load = LOADERS[id]
      return load ? ([id, await load()] as const) : null
    }),
  )
  return new Map(entries.filter((e): e is readonly [ModuleId, ModuleLight] => e !== null))
}

export function ModuleLightsProvider({ children }: { children: ReactNode }) {
  const enabled = useLiveQuery(() => getEnabledModuleIds(db), [])
  // Registry order, as a string: the effect below re-runs only when the set really changes
  const key = enabled ? MODULE_IDS.filter((id) => enabled.has(id)).join(',') : null
  const [state, setState] = useState<LoadedModules>({ enabled: new Set(), lights: new Map(), ready: false })

  useEffect(() => {
    if (key === null) return
    const ids = key ? (key.split(',') as ModuleId[]) : []
    let alive = true
    loadLights(ids)
      .then((lights) => alive && setState({ enabled: new Set(ids), lights, ready: true }))
      .catch((e: unknown) => {
        reportError(e, 'module-lights')
        if (alive) setState({ enabled: new Set(ids), lights: new Map(), ready: true })
      })
    return () => {
      alive = false
    }
  }, [key])

  return (
    <ModuleLightsContext.Provider value={state}>
      {children}
      <ModuleSheetHost />
    </ModuleLightsContext.Provider>
  )
}

/** Renders the module sheet opened with `openModuleSheet` (kept mounted after closing for its exit animation). */
function ModuleSheetHost() {
  const { lights } = useModuleLights()
  const current = useModuleSheetStore((s) => s.current)
  const open = useModuleSheetStore((s) => s.open)
  const seq = useModuleSheetStore((s) => s.seq)
  const close = useModuleSheetStore((s) => s.close)
  if (!current) return null
  const Sheet = lights.get(current.moduleId)?.sheets?.[current.sheet]
  if (!Sheet) return null
  return (
    <Suspense fallback={null}>
      <Sheet key={seq} open={open} onClose={close} props={current.props} />
    </Suspense>
  )
}
