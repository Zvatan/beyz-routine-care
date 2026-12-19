import { tw } from './i18n'

/** Fixed symptom ids (PRD M09), stored on `cycleDays.symptoms`; user symptoms are stored as `custom:<name>`. */
export const SYMPTOMS = [
  'cramps',
  'headache',
  'bloating',
  'breastTenderness',
  'acne',
  'fatigue',
  'appetite',
  'nausea',
  'backPain',
  'moodSwings',
  'sleepIssues',
] as const

export type SymptomId = (typeof SYMPTOMS)[number]

export const CUSTOM_PREFIX = 'custom:'

export const isSymptomId = (s: string): s is SymptomId => (SYMPTOMS as readonly string[]).includes(s)

/** The words for a stored symptom: a fixed one's label, or the user's own text. */
export function symptomLabel(stored: string): string {
  if (stored.startsWith(CUSTOM_PREFIX)) return stored.slice(CUSTOM_PREFIX.length)
  return isSymptomId(stored) ? tw(`symptomList.${stored}`) : stored
}
