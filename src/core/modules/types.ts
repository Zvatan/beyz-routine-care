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

/**
 * A cross-module action, e.g. a routine step running `water.addLog` (ARCHITECTURE §3.3). `run` returns a reference to
 * what it wrote (a record id) so the caller can store it and `revert` it later — a routine step unticked after a reload
 * still removes exactly the record it created (PRD M05 acceptance).
 */
export interface ModuleAction {
  run: (payload: Record<string, unknown>) => Promise<string | void>
  revert?: (ref: string) => Promise<void>
}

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
  /** The outer band (M09) */
  cycle?: CycleBand
}

/** Something placed in time on the calendar's week and day views (PRD M03, M19). */
export interface AgendaItem {
  id: string
  moduleId: ModuleId
  dayKey: DayKey
  /** epoch ms; without a start the item belongs to the day, not to an hour (unscheduled task tray) */
  start?: number
  end?: number
  title: string
  detail?: string
  kind: 'task' | 'routine' | 'sleep' | 'med'
  /** Colour of the block (a task's list, a routine's time of day); defaults to the module's family */
  family?: ColorFamily
  done?: boolean
  /** The planner may drag it to another time or day (tasks) */
  movable?: boolean
  /** Its editor */
  edit?: { sheet: string; props: Record<string, unknown> }
}

/** How a day looks in the cycle colour language (DESIGN_SYSTEM §2.6), with the words a screen reader says. */
export interface DayMark {
  tone?: 'period' | 'predicted' | 'range' | 'fertile' | 'late'
  marker?: 'spot' | 'ovulation'
  label: string
}

/** The cycle band of the dial (DESIGN_SYSTEM §6.1): shares of the cycle, 0 at the top. */
export interface CycleBand {
  /** How far into the cycle today is (0–1, capped) */
  progress: number
  /** Estimated fertile window, as shares of the cycle */
  fertile?: readonly [number, number]
  /** Estimated next period's range */
  predicted?: readonly [number, number]
  late: boolean
}

/** A daily number a habit can be linked to (PRD M06 "modül bağlantısı"), e.g. water ml or sleep minutes. */
export interface MetricDefinition {
  /** Unit shown with the threshold ("ml", "dk") */
  unit: string
  label: () => string
  /** Values per day for an inclusive range; days without data are absent */
  daily: (db: AppDB, from: DayKey, to: DayKey) => Promise<ReadonlyMap<DayKey, number>>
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
  /** Items with a time on the calendar's week/day views (and the unscheduled tray), for an inclusive day range */
  agenda?: (ctx: ModuleContext, from: DayKey, to: DayKey) => Promise<AgendaItem[]>
  /** Days drawn in the cycle colour language on the month view (instead of a dot) */
  dayMarks?: (ctx: ModuleContext, from: DayKey, to: DayKey) => Promise<ReadonlyMap<DayKey, DayMark>>
  /** Days with records in an inclusive range — the dots of the month view's layer */
  calendarDays?: (ctx: ModuleContext, from: DayKey, to: DayKey) => Promise<ReadonlySet<DayKey>>
  /** Daily numbers other modules may link to (habits) */
  metrics?: Readonly<Record<string, MetricDefinition>>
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
