import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../core/db/db'
import { DEFAULT_PROFILE } from '../../core/db/defaults'
import type { NewRecord, ProfileRecord } from '../../core/db/types'

/** Suggested personal goals (PRD M01 step 6); stored by id, the user's own goals as text. */
export const GOAL_IDS = ['sleep', 'water', 'movement', 'stress', 'cycle', 'focus'] as const

export type ProfileView = NewRecord<ProfileRecord>

/** The stored profile, or the empty default — every field is optional. */
export function useProfile(): ProfileView | undefined {
  return useLiveQuery(async () => (await db.profile.get('profile')) ?? DEFAULT_PROFILE, [])
}
