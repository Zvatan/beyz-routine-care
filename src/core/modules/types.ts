import type { ColorFamily, ModuleId } from '../db/types'
import type { TableName } from '../db/schema'

export type { ModuleId }

/** Grouping used by Profile → Modules and onboarding (PRD M01 step 3). */
export type ModuleGroup = 'health' | 'planning' | 'reflection'

/** Lucide icon names from DESIGN_SYSTEM §11 (mapped to components in design/moduleIcons.tsx). */
export type ModuleIconName =
  | 'glass-water'
  | 'moon'
  | 'flower-2'
  | 'face-slightly-smiling'
  | 'coffee'
  | 'activity'
  | 'utensils'
  | 'pill'
  | 'scale'
  | 'repeat'
  | 'list-checks'
  | 'circle-check'
  | 'calendar-clock'
  | 'notebook-pen'
  | 'target'
  | 'timer'

/** A cross-module action, e.g. a routine step running `water.addLog` (ARCHITECTURE §3.3). */
export type ModuleAction = (payload: Record<string, unknown>) => Promise<void>

/**
 * Today-screen integrations loaded at startup for enabled modules (ARCHITECTURE §5).
 * Widgets, quick actions, NLP matchers, dial layers etc. are added here as their phases arrive.
 */
export interface ModuleLight {
  actions?: Record<string, ModuleAction>
}

/** Static, tiny metadata: the registry ships in the first bundle; everything heavy is lazy. */
export interface ModuleDefinition {
  id: ModuleId
  /** PRD traceability code (M03–M18) */
  code: string
  family: ColorFamily
  group: ModuleGroup
  icon: ModuleIconName
  /** Enabling this module also enables these (planner → tasks). */
  dependsOn?: ModuleId[]
  /** Tables owned by the module — used by backup and "delete module data". */
  tables: TableName[]
  /** Roadmap phase in which the module's screens arrive. */
  phase: number
  loadLight?: () => Promise<ModuleLight>
}
