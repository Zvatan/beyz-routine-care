import { db } from '../../core/db/db'
import { formatDuration, formatTime } from '../../core/i18n/format'
import type { NlpInput, NlpIntent } from '../../core/nlp/types'
import { toDayKey } from '../../core/time'
import { saveSession } from './data/repo'
import { rangeFromClock, sleepDurationMin } from './domain/sleep'
import { tw } from './i18n'
import LEX from './nlp.tr.json'

const SLEEP = new Set(LEX.sleepWords)
const BED = new Set(LEX.bedWords)
const WAKE = new Set(LEX.wakeWords)
const RANGE = /^(\d{1,2})[:.](\d{2})-(\d{1,2})[:.](\d{2})$/
const CLOCK = /^(\d{1,2})(?:[:.](\d{2}))?$/
const LOCATIVE = new Set(['da', 'de', 'ta', 'te'])

/** Clock minutes written just before `tokens[i]`: "23:30 da yattım", "7 de kalktım". */
function timeBefore(tokens: readonly string[], i: number): number | null {
  let j = i - 1
  if (LOCATIVE.has(tokens[j] ?? '')) j--
  const m = CLOCK.exec(tokens[j] ?? '')
  if (!m) return null
  const h = Number(m[1])
  const min = Number(m[2] ?? 0)
  return h < 24 && min < 60 ? h * 60 + min : null
}

/**
 * "23:30-07:10 uyudum" or "23:30'da yattım 7'de kalktım" → a night session ending today (a range across midnight is
 * handled by `rangeFromClock`). Saving validates like a manual entry.
 */
export function matchSleep(input: NlpInput): NlpIntent | null {
  const tokens = input.norm.split(' ')
  let bed: number | null = null
  let wake: number | null = null
  for (const token of tokens) {
    const r = RANGE.exec(token)
    if (r) {
      bed = Number(r[1]) * 60 + Number(r[2])
      wake = Number(r[3]) * 60 + Number(r[4])
      break
    }
  }
  const hasSleepWord = tokens.some((t) => SLEEP.has(t) || BED.has(t) || WAKE.has(t))
  if (bed === null) {
    const bedAt = tokens.findIndex((t) => BED.has(t))
    const wakeAt = tokens.findIndex((t) => WAKE.has(t))
    if (bedAt < 0 || wakeAt < 0) return null
    bed = timeBefore(tokens, bedAt)
    wake = timeBefore(tokens, wakeAt)
  }
  if (bed === null || wake === null || bed >= 1440 || wake >= 1440) return null
  if (!hasSleepWord && tokens.length > 1) return null

  const { start, end } = rangeFromClock(toDayKey(input.now, 0), bed, wake)
  const minutes = sleepDurationMin({ start, end, awakenings: [] }) ?? 0
  return {
    moduleId: 'sleep',
    kind: 'sleep.add',
    confidence: hasSleepWord ? 0.95 : 0.6,
    chips: [tw('title'), tw('range', { start: formatTime(start), end: formatTime(end) }), formatDuration(minutes)],
    save: async () => {
      const result = await saveSession(db, { type: 'night', start, end, awakenings: [], tags: [] }, { source: 'nlp' })
      if ('check' in result) {
        const problem = result.check.errors[0] ?? null
        return { message: problem ? tw(`errors.${problem}`) : tw(`confirm.${result.check.confirm[0] ?? 'longNight'}`) }
      }
      return { message: tw('saved'), undo: result.undo }
    },
  }
}
