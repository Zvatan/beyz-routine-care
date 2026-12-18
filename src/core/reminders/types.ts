import type { ModuleId, ReminderCategories } from '../db/types'

/**
 * One computed reminder moment (ARCHITECTURE §13). Occurrences are never stored; only their state is
 * (`reminderStates`, id = `moduleId:refId:scheduledAt`).
 */
export interface ReminderOccurrence {
  id: string
  moduleId: ModuleId | 'core'
  refId: string
  scheduledAt: number
  category: keyof ReminderCategories
  /** Specific text, shown only when "İçeriği gizle" is off */
  title: string
  /** Where tapping the reminder leads */
  route?: string
  /** Opens a module sheet instead of a route */
  sheet?: { moduleId: ModuleId; sheet: string; props?: Record<string, unknown> }
}

export const occurrenceId = (moduleId: ModuleId | 'core', refId: string, scheduledAt: number) =>
  `${moduleId}:${refId}:${scheduledAt}`
