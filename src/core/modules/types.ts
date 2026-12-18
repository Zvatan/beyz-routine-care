import type { ComponentType, LazyExoticComponent } from 'react'
import type { AppDB } from '../db/db'
import type { TableName } from '../db/schema'
import type { ColorFamily, ModuleId, SettingsRecord, WidgetSize } from '../db/types'
import type { InsightPeriod } from '../i18n/period'
import type { NlpMatcher, Undo, WriteResult } from '../nlp/types'
import type { ReminderOccurrence } from '../reminders/types'
import type { DayKey } from '../time'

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

export type LazyComponent<P> = LazyExoticComponent<ComponentType<P>>

/**
 * Handed to a module's data providers. They are plain async functions: every Dexie query made inside them is observed
 * when the caller runs them in `useLiveQuery` (Dexie liveQuery tracks nested async calls).
 */
export interface ModuleContext {
  db: AppDB
  dayKey: DayKey
  settings: SettingsRecord
  now: number
}

export interface WidgetProps {
  size: WidgetSize
  dayKey: DayKey
}

export interface WidgetDefinition {
  /** Unique, `<moduleId>.<name>` */
  type: string
  sizes: readonly WidgetSize[]
  defaultSize: WidgetSize
  component: LazyComponent<WidgetProps>
}

/** A Hızlı Ekle button: one tap writes and reports (with undo), or opens the module's sheet. */
export interface QuickAction {
  id: string
  label: () => string
  run: () => Promise<WriteResult | void>
}

export interface TimelineItem {
  id: string
  moduleId: ModuleId
  at: number
  title: string
  detail?: string
  /** Soft-deletes the record and returns how to restore it */
  remove?: () => Promise<Undo>
  /** The module sheet that edits it */
  edit?: { sheet: string; props: Record<string, unknown> }
}

export type DialMarkerKind = 'caffeine' | 'med' | 'routine' | 'task'

export interface DialLayerData {
  /** Actual sleep (absolute ms) shown as closed petals */
  sleep?: readonly { start: number; end: number }[]
  /** Events drawn on the petals at their exact time */
  markers?: readonly { at: number; kind: DialMarkerKind }[]
  /** Centre water vessel */
  water?: { ml: number; goalMl: number }
  /** One sentence for the dial's accessible summary (DESIGN_SYSTEM §6.4) */
  summary?: string
}

export interface CheckinStepProps {
  kind: 'morning' | 'evening'
  dayKey: DayKey
  checkinId: string
  /** Saves happen inside the step; this only moves on */
  onNext: () => void
}

export interface CheckinStep {
  id: string
  kind: 'morning' | 'evening'
  /** Sort key within the flow (PRD §6.2 order) */
  order: number
  component: LazyComponent<CheckinStepProps>
}

/** A module's chart on the Insights tab (PRD M20); without a period it shows the week of `dayKey`. */
export interface InsightsProps {
  dayKey: DayKey
  period?: InsightPeriod
}

export interface ModuleSheetProps {
  open: boolean
  onClose: () => void
  props: Record<string, unknown>
}

/**
 * Today-screen integrations of an enabled module, loaded at startup (ARCHITECTURE §5). Everything with UI is lazy;
 * data providers are plain async functions.
 */
export interface ModuleLight {
  widgets?: readonly WidgetDefinition[]
  quickActions?: readonly QuickAction[]
  nlpMatchers?: readonly NlpMatcher[]
  dial?: (ctx: ModuleContext) => Promise<DialLayerData>
  timeline?: (ctx: ModuleContext) => Promise<TimelineItem[]>
  reminders?: (ctx: ModuleContext) => Promise<ReminderOccurrence[]>
  checkinSteps?: readonly CheckinStep[]
  /** Sheets other screens can open (`openModuleSheet`) */
  sheets?: Readonly<Record<string, LazyComponent<ModuleSheetProps>>>
  /** The module's section on the Insights tab */
  insights?: LazyComponent<InsightsProps>
  /** Its part of the onboarding "Modül kurulumu" step (PRD M01 step 8) */
  setup?: LazyComponent<Record<string, never>>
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
}
