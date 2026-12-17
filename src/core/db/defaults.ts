import { DEFAULT_DAY_START_MINUTES } from '../time'
import type { NewRecord, ProfileRecord, SettingsRecord } from './types'

/** Settings singleton defaults (DATABASE §3.1). */
export const DEFAULT_SETTINGS: NewRecord<SettingsRecord> = {
  id: 'settings',
  theme: 'system',
  dayStartMinutes: DEFAULT_DAY_START_MINUTES,
  weekStartsOn: 1,
  locale: 'tr',
  // PRD §10: notification text is generic by default
  hideNotificationContent: true,
  // PRD §10: quiet hours default to a typical sleep window until onboarding sets the real one
  quietHours: { start: '23:00', end: '07:00' },
  reminderCategories: {
    meds: true,
    water: true,
    routines: true,
    habits: true,
    tasks: true,
    checkins: true,
    backup: true,
    recommendations: true,
  },
  backupReminderDays: 7,
  checkin: { morningEnd: '12:00', eveningStart: '18:00' },
  weeklyReview: { weekday: 0, time: '18:00' },
  caffeine: { halfLifeHours: 5, dailyLimitMg: 400, cutoffHoursBeforeBed: 8.8 },
  water: { reminderIntervalMin: null, defaultContainerId: null, autoExerciseBonus: true },
  body: { hideNumbers: false },
}

export const DEFAULT_PROFILE: NewRecord<ProfileRecord> = {
  id: 'profile',
  personalGoals: [],
  specialStatus: 'none',
}
