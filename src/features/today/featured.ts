import { inCheckinWindow, type CheckinKind } from '../../core/checkin/checkin'
import type { CheckinRecord, SettingsRecord } from '../../core/db/types'
import { parseClock } from '../../core/time'

export type Featured = { kind: 'checkin'; checkin: CheckinKind; started: boolean } | { kind: 'bedtime'; minutesLeft: number } | null

/** The bedtime card appears this long before the usual bedtime */
export const BEDTIME_LEAD_MIN = 60

interface FeaturedInput {
  clock: number
  dayStart: number
  windows: SettingsRecord['checkin']
  morning?: Pick<CheckinRecord, 'completedAt' | 'passedSteps'>
  evening?: Pick<CheckinRecord, 'completedAt' | 'passedSteps'>
  /** Usual bedtime when the sleep module is on */
  bedtime?: string
  sleeping: boolean
}

/**
 * Öne çıkan kart (PRD X04, Phase 1): the one card that matters at this time of day — the morning check-in, then the
 * evening check-in, then getting ready for bed in the hour before the usual bedtime. Nothing otherwise.
 */
export function pickFeatured(i: FeaturedInput): Featured {
  const started = (r?: FeaturedInput['morning']) => !!r?.passedSteps?.length
  if (inCheckinWindow('morning', i.clock, i.dayStart, i.windows) && !i.morning?.completedAt) {
    return { kind: 'checkin', checkin: 'morning', started: started(i.morning) }
  }
  if (inCheckinWindow('evening', i.clock, i.dayStart, i.windows) && !i.evening?.completedAt) {
    return { kind: 'checkin', checkin: 'evening', started: started(i.evening) }
  }
  if (i.bedtime && !i.sleeping) {
    const left = (parseClock(i.bedtime) - i.clock + 1440) % 1440
    if (left > 0 && left <= BEDTIME_LEAD_MIN) return { kind: 'bedtime', minutesLeft: left }
  }
  return null
}
