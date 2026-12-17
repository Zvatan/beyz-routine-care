import { Dexie, type Table } from 'dexie'
import { DEFAULT_PROFILE, DEFAULT_SETTINGS } from './defaults'
import { DB_NAME, SCHEMA_V1, SCHEMA_VERSION, type TableName } from './schema'
import type {
  AppMetaRecord,
  AttachmentRecord,
  BaseRecord,
  BodyMeasurementRecord,
  CaffeineDrinkRecord,
  CaffeineLogRecord,
  CheckinRecord,
  CycleDayRecord,
  DailyStepsRecord,
  DashboardLayoutRecord,
  DayFlagsRecord,
  ErrorLogRecord,
  ExerciseLogRecord,
  FocusSessionRecord,
  GoalRecord,
  HabitLogRecord,
  HabitRecord,
  InsightsCacheRecord,
  JournalEntryRecord,
  MealRecord,
  MedLogRecord,
  MedRecord,
  ModuleRecord,
  MoodEntryRecord,
  NewRecord,
  PeriodRecord,
  ProfileRecord,
  RecommendationStateRecord,
  ReminderStateRecord,
  RoutineRecord,
  RoutineRunRecord,
  SettingsRecord,
  SleepSessionRecord,
  TaskCompletionRecord,
  TaskListRecord,
  TaskRecord,
  WaterContainerRecord,
  WaterGoalRecord,
  WaterLogRecord,
  WeeklyReviewRecord,
} from './types'

/** Record type of every table that carries BaseRecord fields. */
export interface RecordTables {
  appMeta: AppMetaRecord
  settings: SettingsRecord
  profile: ProfileRecord
  modules: ModuleRecord
  dashboardLayouts: DashboardLayoutRecord
  dayFlags: DayFlagsRecord
  checkins: CheckinRecord
  reminderStates: ReminderStateRecord
  waterLogs: WaterLogRecord
  waterContainers: WaterContainerRecord
  waterGoals: WaterGoalRecord
  sleepSessions: SleepSessionRecord
  moodEntries: MoodEntryRecord
  caffeineLogs: CaffeineLogRecord
  caffeineDrinks: CaffeineDrinkRecord
  periods: PeriodRecord
  cycleDays: CycleDayRecord
  taskLists: TaskListRecord
  tasks: TaskRecord
  taskCompletions: TaskCompletionRecord
  routines: RoutineRecord
  routineRuns: RoutineRunRecord
  habits: HabitRecord
  habitLogs: HabitLogRecord
  bodyMeasurements: BodyMeasurementRecord
  meds: MedRecord
  medLogs: MedLogRecord
  exerciseLogs: ExerciseLogRecord
  dailySteps: DailyStepsRecord
  meals: MealRecord
  journalEntries: JournalEntryRecord
  attachments: AttachmentRecord
  goals: GoalRecord
  focusSessions: FocusSessionRecord
  weeklyReviews: WeeklyReviewRecord
  insightsCache: InsightsCacheRecord
  recommendationStates: RecommendationStateRecord
}

export type RecordTableName = keyof RecordTables

export type RecordTable<K extends RecordTableName> = Table<RecordTables[K], string, NewRecord<RecordTables[K]>>

export type AppDB = Dexie & { [K in RecordTableName]: RecordTable<K> } & {
  errorLog: Table<ErrorLogRecord, number>
}

// Compile-time guard: the schema and the record map list exactly the same tables.
type Missing = Exclude<TableName, RecordTableName | 'errorLog'> | Exclude<RecordTableName, TableName>
const schemaMatchesTypes: [Missing] extends [never] ? true : Missing = true
void schemaMatchesTypes

/** Fills BaseRecord fields. Values already present (e.g. from a backup restore) are kept. */
function installBaseRecordHooks(db: Dexie) {
  for (const table of db.tables) {
    if (table.name === 'errorLog') continue
    table.hook('creating', (_key, obj: BaseRecord) => {
      const now = Date.now()
      obj.createdAt ??= now
      obj.updatedAt ??= obj.createdAt
      obj.deletedAt ??= null
      obj.rev ??= 1
    })
    table.hook('updating', (mods: Partial<BaseRecord>, _key, obj: BaseRecord) => {
      const extra: Partial<BaseRecord> = { updatedAt: Date.now() }
      if (!('rev' in mods)) extra.rev = (obj.rev ?? 0) + 1
      return extra
    })
  }
}

/** Creates (but does not open) the app database. Tests pass a unique name for isolation. */
export function createDb(name: string = DB_NAME): AppDB {
  const db = new Dexie(name) as AppDB
  db.version(SCHEMA_VERSION).stores(SCHEMA_V1)
  installBaseRecordHooks(db)

  db.on('populate', async (tx) => {
    const now = Date.now()
    await tx.table<AppMetaRecord, string, NewRecord<AppMetaRecord>>('appMeta').bulkAdd([
      { id: 'schemaVersion', value: SCHEMA_VERSION },
      { id: 'installId', value: crypto.randomUUID() },
      { id: 'firstRunAt', value: now },
    ])
    await tx.table<SettingsRecord, string, NewRecord<SettingsRecord>>('settings').add(structuredClone(DEFAULT_SETTINGS))
    await tx.table<ProfileRecord, string, NewRecord<ProfileRecord>>('profile').add(structuredClone(DEFAULT_PROFILE))
  })

  return db
}

/** The app-wide database instance. */
export const db: AppDB = createDb()
