/** IndexedDB database name (DATABASE.md header). */
export const DB_NAME = 'beyz-routine-care'

/** Current schema version. Bump together with a new `db.version(n)` + fixture migration test. */
export const SCHEMA_VERSION = 1

/**
 * Schema v1 — every table exists from the start, even for modules built in later phases (DATABASE §2).
 * Booleans are never indexed (not valid IndexedDB keys).
 */
export const SCHEMA_V1 = {
  // System
  appMeta: 'id',
  settings: 'id',
  profile: 'id',
  modules: 'id',
  dashboardLayouts: 'id',
  errorLog: '++seq, at',

  // Today & shared
  dayFlags: 'id, &dayKey',
  checkins: 'id, dayKey, [kind+dayKey]',
  reminderStates: 'id, status, scheduledAt',

  // Water (M07)
  waterLogs: 'id, dayKey, at',
  waterContainers: 'id',
  waterGoals: 'id, effectiveFrom',

  // Sleep (M08)
  sleepSessions: 'id, dayKey, start, type',

  // Mood & energy (M10)
  moodEntries: 'id, dayKey, at, *emotions, *contexts',

  // Caffeine (M13)
  caffeineLogs: 'id, dayKey, at',
  caffeineDrinks: 'id',

  // Cycle (M09)
  periods: 'id, startDayKey',
  cycleDays: 'id, &dayKey, *symptoms',

  // Tasks, routines, habits (M04, M05, M06) — the planner (M03) uses these
  taskLists: 'id',
  tasks: 'id, status, dueDayKey, listId, parentId, scheduledStart, *tags, [status+dueDayKey]',
  taskCompletions: 'id, taskId, dayKey',
  routines: 'id',
  routineRuns: 'id, dayKey, [routineId+dayKey]',
  habits: 'id',
  habitLogs: 'id, dayKey, [habitId+dayKey]',

  // Body & care (M11, M12, M14, M15)
  bodyMeasurements: 'id, dayKey, [kind+dayKey]',
  meds: 'id',
  medLogs: 'id, dayKey, scheduledAt, [medId+dayKey]',
  exerciseLogs: 'id, dayKey, at',
  dailySteps: 'id, &dayKey',
  meals: 'id, dayKey, at, *tags',

  // Reflection & focus (M16, M17, M18, X11)
  journalEntries: 'id, dayKey, kind, *tags, *searchTokens',
  attachments: 'id, ownerId',
  goals: 'id, status',
  focusSessions: 'id, dayKey, startedAt, taskId',
  weeklyReviews: 'id, &weekKey',

  // Insights & recommendations (M20, M21)
  insightsCache: 'id, computedAt',
  recommendationStates: 'id',
} as const

export type TableName = keyof typeof SCHEMA_V1
