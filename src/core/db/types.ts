/**
 * Record types for schema v1 (DATABASE.md §3). Modules import these from core/db; they never
 * declare tables of their own.
 */
import type { DayKey, WeekKey } from '../time'

// ---------- Shared ----------

/** Filled automatically by the Dexie hooks in db.ts (DATABASE §1.2). */
export interface BaseRecord {
  id: string
  createdAt: number
  updatedAt: number
  /** Soft delete: null = live. Purged for good after 30 days. */
  deletedAt: number | null
  /** +1 on every update (future sync). */
  rev: number
}

export type EntrySource = 'manual' | 'quickAdd' | 'nlp' | 'checkin' | 'routine' | 'widget' | 'dial'

/** Any record with a moment in time (DATABASE §1.3). */
export interface TimedEntry {
  /** epoch ms */
  at: number
  /** minutes east of UTC at `at` (Türkiye: 180) */
  tzOffset: number
  dayKey: DayKey
  source: EntrySource
}

/** What callers pass to add/put: the hook-managed fields are optional. */
export type NewRecord<T extends BaseRecord> = Omit<T, 'createdAt' | 'updatedAt' | 'deletedAt' | 'rev'> &
  Partial<Pick<BaseRecord, 'createdAt' | 'updatedAt' | 'deletedAt' | 'rev'>>

/** DESIGN_SYSTEM §2.2. Stored on records (meds, habits…), so ids never change; `sun` added in design 2.0. */
export type ColorFamily = 'lavender' | 'sage' | 'sky' | 'rose' | 'sand' | 'sun' | 'neutral'

export type ModuleId =
  | 'planner'
  | 'tasks'
  | 'routines'
  | 'habits'
  | 'water'
  | 'sleep'
  | 'cycle'
  | 'mood'
  | 'body'
  | 'meds'
  | 'caffeine'
  | 'exercise'
  | 'nutrition'
  | 'journal'
  | 'goals'
  | 'focus'

/** "HH:mm" */
export type ClockTime = string

// ---------- System ----------

export type AppMetaKey =
  | 'schemaVersion'
  | 'installId'
  | 'firstRunAt'
  | 'onboardingCompletedAt'
  | 'lastBackupAt'
  | 'lastPurgeAt'
  | 'lastInsightsRunAt'
  | 'persistGranted'

export interface AppMetaRecord extends BaseRecord {
  id: AppMetaKey
  value: string | number | boolean | null
}

export interface ReminderCategories {
  meds: boolean
  water: boolean
  routines: boolean
  habits: boolean
  tasks: boolean
  checkins: boolean
  backup: boolean
  recommendations: boolean
}

export interface SettingsRecord extends BaseRecord {
  id: 'settings'
  dayStartMinutes: number
  weekStartsOn: 0 | 1
  locale: 'tr'
  hideNotificationContent: boolean
  quietHours: { start: ClockTime; end: ClockTime }
  reminderCategories: ReminderCategories
  backupReminderDays: number
  checkin: { morningEnd: ClockTime; eveningStart: ClockTime }
  weeklyReview: { weekday: number; time: ClockTime }
  caffeine: { halfLifeHours: number; dailyLimitMg: number; cutoffHoursBeforeBed: number }
  water: { reminderIntervalMin: number | null; defaultContainerId: string | null; autoExerciseBonus: boolean }
  body: { hideNumbers: boolean }
}

export type Gender = 'female' | 'male' | 'other' | 'unspecified'
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'high'
export type SpecialStatus = 'none' | 'pregnant' | 'breastfeeding'

export interface ProfileRecord extends BaseRecord {
  id: 'profile'
  displayName?: string
  birthDate?: DayKey
  gender?: Gender
  heightCm?: number
  activityLevel?: ActivityLevel
  usualSleep?: { bedtime: ClockTime; wake: ClockTime }
  work?: { days: number[]; start: ClockTime; end: ClockTime } | 'irregular'
  personalGoals: string[]
  specialStatus: SpecialStatus
}

export interface ModuleRecord extends BaseRecord {
  id: ModuleId
  enabled: boolean
  enabledAt?: number
  config: Record<string, unknown>
}

export type WidgetSize = 'S' | 'M' | 'L'

export interface DashboardLayoutRecord extends BaseRecord {
  id: 'default' | 'morning' | 'day' | 'evening'
  widgets: { instanceId: string; widgetType: string; moduleId: ModuleId | null; size: WidgetSize }[]
  /** Modules whose default widget was placed once: a removed widget never comes back by itself */
  placedModules?: ModuleId[]
}

/** Not a BaseRecord: append-only, auto-increment key, max 200 rows, never backed up. */
export interface ErrorLogRecord {
  seq?: number
  at: number
  message: string
  stack?: string
  context?: string
}

// ---------- Today & shared ----------

export interface DayFlagsRecord extends BaseRecord {
  dayKey: DayKey
  hardDay: boolean
  sick: boolean
  restDay: boolean
  note?: string
}

export interface CheckinRecord extends BaseRecord {
  kind: 'morning' | 'evening'
  dayKey: DayKey
  startedAt: number
  completedAt?: number
  steps: {
    sleepSessionId?: string
    moodEntryId?: string
    intention?: string
    priorityTaskIds?: string[]
    gratitude?: string
    summaryJournalId?: string
    tomorrowTaskId?: string
  }
  /** Step ids passed or skipped: a check-in left halfway resumes at the first step not in here */
  passedSteps?: string[]
}

export interface ReminderStateRecord extends BaseRecord {
  /** `moduleId:refId:scheduledAt` */
  id: string
  moduleId: ModuleId | 'core'
  refId: string
  scheduledAt: number
  status: 'shown' | 'done' | 'dismissed' | 'snoozed'
  snoozeUntil?: number
}

// ---------- Health ----------

export interface WaterLogRecord extends BaseRecord, TimedEntry {
  amountMl: number
  containerId?: string
  note?: string
}

export interface WaterContainerRecord extends BaseRecord {
  name: string
  amountMl: number
  icon: string
  order: number
  isDefault: boolean
}

export interface WaterGoalRecord extends BaseRecord {
  effectiveFrom: DayKey
  goalMl: number
  recommendedMl: number
  breakdown: { kind: 'base' | 'exercise' | 'pregnancy' | 'breastfeeding'; ml: number; sourceId: string }[]
  isCustom: boolean
}

export interface Interval {
  start: number
  end: number
}

export interface SleepSessionRecord extends BaseRecord {
  type: 'night' | 'nap'
  start: number
  /** null = still sleeping */
  end: number | null
  tzOffset: number
  dayKey: DayKey
  awakenings: Interval[]
  quality?: number
  tags: string[]
  note?: string
  source: EntrySource
}

export interface MoodEntryRecord extends BaseRecord, TimedEntry {
  /** 1–5; optional because an energy-only entry is valid (PRD §6.2 morning check-in: energy, then mood optional) */
  mood?: number
  energy?: number
  emotions: string[]
  contexts: string[]
  note?: string
}

export interface CaffeineLogRecord extends BaseRecord, TimedEntry {
  drinkId?: string
  /** name at logging time */
  name: string
  volumeMl?: number
  mg: number
}

export interface CaffeineDrinkRecord extends BaseRecord {
  name: string
  defaultVolumeMl: number
  mgPerServing: number
  icon: string
  order: number
  isBuiltIn: boolean
  sourceId?: string
}

export interface PeriodRecord extends BaseRecord {
  startDayKey: DayKey
  /** null = ongoing */
  endDayKey: DayKey | null
  note?: string
}

export interface CycleDayRecord extends BaseRecord {
  dayKey: DayKey
  flow?: 'spotting' | 'light' | 'medium' | 'heavy'
  symptoms: string[]
  discharge?: string
  note?: string
}

export interface BodyMeasurementRecord extends BaseRecord, TimedEntry {
  kind: 'weight' | 'waist' | 'hip' | 'chest' | 'arm' | 'thigh' | 'bodyFat'
  value: number
  unit: 'kg' | 'cm' | '%'
}

export interface MedRecord extends BaseRecord {
  name: string
  form: string
  doseAmount: number
  doseUnit: string
  schedule: {
    type: 'times' | 'weekdays' | 'everyNDays' | 'cyclic' | 'asNeeded'
    times: ClockTime[]
    days?: number[]
    everyN?: number
    cycleOn?: number
    cycleOff?: number
    cycleStart?: DayKey
    maxPerDay?: number
  }
  startDayKey: DayKey
  endDayKey?: DayKey
  instructions?: string
  stock?: { count: number; perDose: number; refillThreshold: number }
  family: ColorFamily
  archived: boolean
}

export interface MedLogRecord extends BaseRecord {
  medId: string
  scheduledAt?: number
  at?: number
  tzOffset: number
  dayKey: DayKey
  status: 'taken' | 'skipped'
  doseAmount: number
  reason?: string
}

export interface ExerciseLogRecord extends BaseRecord, TimedEntry {
  type: string
  durationMin: number
  intensity: 'light' | 'moderate' | 'vigorous'
  rpe?: number
  distanceKm?: number
  isStrength: boolean
  note?: string
}

export interface DailyStepsRecord extends BaseRecord {
  dayKey: DayKey
  steps: number
}

export interface MealRecord extends BaseRecord, TimedEntry {
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack'
  description: string
  tags: string[]
  hungerBefore?: number
  fullnessAfter?: number
  attachmentIds: string[]
  note?: string
}

// ---------- Planning ----------

export interface RecurrenceRule {
  type: 'daily' | 'weekdays' | 'monthDay' | 'yearly' | 'everyNDays' | 'afterCompletion' | 'cyclic'
  days?: number[]
  monthDay?: number
  n?: number
  on?: number
  off?: number
  anchorDayKey: DayKey
  until?: DayKey
}

export interface TaskListRecord extends BaseRecord {
  name: string
  family: ColorFamily
  order: number
  archived: boolean
}

export interface TaskRecord extends BaseRecord {
  title: string
  notes?: string
  status: 'open' | 'done' | 'cancelled'
  priority: 0 | 1 | 2 | 3
  listId?: string
  tags: string[]
  dueDayKey?: DayKey
  dueTime?: ClockTime
  durationMin?: number
  scheduledStart?: number
  scheduledEnd?: number
  recurrence?: RecurrenceRule
  parentId?: string
  order: number
  completedAt?: number
  reminderOffsetMin?: number
}

export interface TaskCompletionRecord extends BaseRecord {
  taskId: string
  dayKey: DayKey
  at: number
  occurrenceDayKey: DayKey
}

export interface ModuleActionRef {
  moduleId: ModuleId
  action: string
  payload: Record<string, unknown>
}

export interface RoutineRecord extends BaseRecord {
  name: string
  timeOfDay: 'morning' | 'midday' | 'evening' | 'custom'
  time?: ClockTime
  days: number[]
  steps: { id: string; text: string; durationMin?: number; action?: ModuleActionRef }[]
  reminder: boolean
  archived: boolean
  order: number
}

export interface RoutineRunRecord extends BaseRecord {
  routineId: string
  dayKey: DayKey
  startedAt: number
  completedAt?: number
  doneStepIds: string[]
  skipped: boolean
  /** What a linked step wrote (step id → record id from the module action), so unticking removes exactly that (M05) */
  actionRefs?: Record<string, string>
}

export interface HabitRecord extends BaseRecord {
  name: string
  icon: string
  family: ColorFamily
  kind: 'boolean' | 'count' | 'duration'
  target: number
  unit?: string
  frequency: {
    type: 'daily' | 'weekdays' | 'timesPerWeek' | 'timesPerMonth' | 'everyNDays'
    days?: number[]
    times?: number
    n?: number
  }
  startDayKey: DayKey
  reminderTime?: ClockTime
  linkedMetric?: { moduleId: ModuleId; metricId: string; threshold: number }
  archived: boolean
  order: number
}

export interface HabitLogRecord extends BaseRecord {
  habitId: string
  dayKey: DayKey
  value: number
  status: 'done' | 'partial' | 'skipped'
  at: number
}

// ---------- Reflection & focus ----------

export interface JournalEntryRecord extends BaseRecord {
  kind: 'journal' | 'note'
  dayKey?: DayKey
  title?: string
  body: string
  tags: string[]
  moodEntryId?: string
  promptId?: string
  attachmentIds: string[]
  pinned: boolean
  checklist?: { id: string; text: string; done: boolean }[]
  searchTokens: string[]
}

export interface AttachmentRecord extends BaseRecord {
  ownerTable: string
  ownerId: string
  blob: Blob
  mime: string
  width: number
  height: number
  sizeBytes: number
}

export interface GoalRecord extends BaseRecord {
  title: string
  why?: string
  kind: 'metric' | 'habit' | 'milestone'
  metric?: {
    moduleId: ModuleId
    metricId: string
    aggregation: string
    target: number
    direction: 'increase' | 'decrease' | 'reach'
    unit: string
    baseline: number
  }
  habitIds: string[]
  milestones: { id: string; text: string; doneAt?: number }[]
  startDayKey: DayKey
  dueDayKey?: DayKey
  status: 'active' | 'done' | 'paused' | 'archived'
  order: number
}

export interface FocusSessionRecord extends BaseRecord {
  kind: 'focus' | 'shortBreak' | 'longBreak'
  plannedMin: number
  startedAt: number
  endedAt?: number
  pausedAt?: number
  pausedTotalMs: number
  taskId?: string
  completed: boolean
  dayKey: DayKey
}

export interface WeeklyReviewRecord extends BaseRecord {
  weekKey: WeekKey
  summary: Record<string, unknown>
  reflection?: string
  nextWeekFocus?: string
}

// ---------- Insights & recommendations ----------

export interface InsightsCacheRecord extends BaseRecord {
  /** `hypothesisId:variant:asOfDayKey` */
  id: string
  computedAt: number
  dataHash: string
  result: {
    status: 'insufficient' | 'none' | 'possible' | 'clear'
    n: number
    rho?: number
    q?: number
    effect?: number
    periodStart: DayKey
    periodEnd: DayKey
  }
}

export interface RecommendationStateRecord extends BaseRecord {
  /** rule id */
  id: string
  lastShownAt?: number
  timesShown: number
  dismissedUntil?: number
  neverShow: boolean
}
