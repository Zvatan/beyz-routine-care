import type { ModuleDefinition, ModuleId } from './types'

/**
 * All 16 selectable modules (PRD §5.2). Order = display order in Profile → Modules.
 * Families follow DESIGN_SYSTEM §2.3.
 */
export const MODULES: readonly ModuleDefinition[] = [
  { id: 'water', code: 'M07', family: 'sky', group: 'health', icon: 'glass-water', phase: 1, tables: ['waterLogs', 'waterContainers', 'waterGoals'] },
  { id: 'sleep', code: 'M08', family: 'lavender', group: 'health', icon: 'moon', phase: 1, tables: ['sleepSessions'] },
  { id: 'mood', code: 'M10', family: 'lavender', group: 'health', icon: 'face-slightly-smiling', phase: 1, tables: ['moodEntries'] },
  { id: 'caffeine', code: 'M13', family: 'sand', group: 'health', icon: 'coffee', phase: 1, tables: ['caffeineLogs', 'caffeineDrinks'] },
  { id: 'cycle', code: 'M09', family: 'rose', group: 'health', icon: 'flower-2', phase: 3, tables: ['periods', 'cycleDays'] },
  { id: 'meds', code: 'M12', family: 'sage', group: 'health', icon: 'pill', phase: 4, tables: ['meds', 'medLogs'] },
  { id: 'body', code: 'M11', family: 'rose', group: 'health', icon: 'scale', phase: 4, tables: ['bodyMeasurements'] },
  { id: 'exercise', code: 'M14', family: 'sky', group: 'health', icon: 'activity', phase: 4, tables: ['exerciseLogs', 'dailySteps'] },
  { id: 'nutrition', code: 'M15', family: 'sand', group: 'health', icon: 'utensils', phase: 4, tables: ['meals'] },
  { id: 'tasks', code: 'M04', family: 'neutral', group: 'planning', icon: 'circle-check', phase: 2, tables: ['taskLists', 'tasks', 'taskCompletions'] },
  { id: 'planner', code: 'M03', family: 'neutral', group: 'planning', icon: 'calendar-clock', phase: 2, tables: [], dependsOn: ['tasks'] },
  { id: 'routines', code: 'M05', family: 'sage', group: 'planning', icon: 'list-checks', phase: 2, tables: ['routines', 'routineRuns'] },
  { id: 'habits', code: 'M06', family: 'sage', group: 'planning', icon: 'repeat', phase: 2, tables: ['habits', 'habitLogs'] },
  { id: 'goals', code: 'M17', family: 'sage', group: 'planning', icon: 'target', phase: 5, tables: ['goals'] },
  { id: 'focus', code: 'M18', family: 'lavender', group: 'planning', icon: 'timer', phase: 5, tables: ['focusSessions'] },
  { id: 'journal', code: 'M16', family: 'lavender', group: 'reflection', icon: 'notebook-pen', phase: 5, tables: ['journalEntries'] },
]

const byId = new Map(MODULES.map((m) => [m.id, m]))

export function getModule(id: ModuleId): ModuleDefinition {
  const m = byId.get(id)
  if (!m) throw new Error(`Unknown module: ${id}`)
  return m
}

export const MODULE_IDS: readonly ModuleId[] = MODULES.map((m) => m.id)
