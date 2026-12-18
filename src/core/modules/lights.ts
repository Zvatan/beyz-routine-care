import { createContext, useContext } from 'react'
import { create } from 'zustand'
import type { ModuleId } from '../db/types'
import type { ModuleLight } from './types'

export interface LoadedModules {
  enabled: ReadonlySet<ModuleId>
  /** Lights of enabled modules that have one (modules of later phases have none yet) */
  lights: ReadonlyMap<ModuleId, ModuleLight>
  /** False until the first load finished */
  ready: boolean
}

/** Filled by the app shell (`app/ModuleLights.tsx`); features read it instead of importing modules. */
export const ModuleLightsContext = createContext<LoadedModules>({ enabled: new Set(), lights: new Map(), ready: false })

export const useModuleLights = () => useContext(ModuleLightsContext)

/** Enabled lights as [id, light] pairs in registry order (stable for rendering). */
export function lightEntries(loaded: LoadedModules): [ModuleId, ModuleLight][] {
  return [...loaded.lights.entries()]
}

export interface OpenModuleSheet {
  moduleId: ModuleId
  sheet: string
  props: Record<string, unknown>
}

interface ModuleSheetState {
  current: OpenModuleSheet | null
  open: boolean
  /** Increments per opening, so a reopened sheet starts with fresh state */
  seq: number
  show: (sheet: OpenModuleSheet) => void
  close: () => void
}

/** The one module sheet open at a time (transient UI state → Zustand). Kept after closing for the exit animation. */
export const useModuleSheetStore = create<ModuleSheetState>((set) => ({
  current: null,
  open: false,
  seq: 0,
  show: (sheet) => set((s) => ({ current: sheet, open: true, seq: s.seq + 1 })),
  close: () => set({ open: false }),
}))

/** Opens a sheet a module registered in `light.sheets` — from Today, Hızlı Ekle, the timeline or reminders. */
export function openModuleSheet(moduleId: ModuleId, sheet: string, props: Record<string, unknown> = {}) {
  useModuleSheetStore.getState().show({ moduleId, sheet, props })
}
