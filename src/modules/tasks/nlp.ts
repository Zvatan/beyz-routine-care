import { db } from '../../core/db/db'
import { formatDayLong, formatTime } from '../../core/i18n/format'
import { trUpper } from '../../core/i18n/text'
import { normalize, tokenize } from '../../core/nlp/normalize'
import type { NlpInput, NlpIntent } from '../../core/nlp/types'
import { formatClock, toDayKey, dayKeyToDate } from '../../core/time'
import { addTask } from './data/repo'
import { tw } from './i18n'

/** Confidence of a task with a date or time ("yarın 10'da diş hekimi") and of the fallback for anything else. */
const DATED = 0.75
const FALLBACK = 0.3

/**
 * The title in the user's own spelling: the raw words minus the ones that made the date ("Yarın 10'da Diş hekimi" →
 * "Diş hekimi"). Each raw word is normalised the same way as the input and dropped when all its parts were used.
 */
export function taskTitle(raw: string, whenText: string | undefined): string {
  const used = new Map<string, number>()
  for (const w of whenText ? whenText.split(' ') : []) used.set(w, (used.get(w) ?? 0) + 1)
  const kept = raw
    .trim()
    .split(/\s+/)
    .filter((word) => {
      const parts = tokenize(normalize(word))
      if (!parts.length || !parts.every((p) => (used.get(p) ?? 0) > 0)) return true
      for (const p of parts) used.set(p, (used.get(p) ?? 1) - 1)
      return false
    })
    .join(' ')
    .replace(/^[,.;:\-–\s]+|[,.;:\-–\s]+$/g, '')
  return kept ? trUpper(kept.charAt(0)) + kept.slice(1) : ''
}

/**
 * Tasks from Hızlı Ekle (PRD §6.3): a date and/or time makes a dated task; text nobody else understood becomes a plain
 * task with low confidence, offered as an alternative the user can pick ("kullanıcı türünü değiştirebilir").
 */
export function matchTask(input: NlpInput): NlpIntent | null {
  const title = taskTitle(input.raw, input.when?.text)
  if (!title) return null
  const when = input.when
  const dueDayKey = when ? toDayKey(when.at, input.dayStartMinutes) : undefined
  const d = when ? new Date(when.at) : null
  const dueTime = d && when?.hasTime ? formatClock(d.getHours() * 60 + d.getMinutes()) : undefined
  const whenLabel = dueDayKey
    ? [formatDayLong(dayKeyToDate(dueDayKey)), ...(when?.hasTime && d ? [formatTime(d)] : [])].join(' ')
    : tw('nlp.noDate')
  return {
    moduleId: 'tasks',
    kind: when ? 'tasks.dated' : 'tasks.plain',
    confidence: when ? DATED : FALLBACK,
    chips: [tw('nlp.chip'), title, whenLabel],
    save: async () => {
      const { undo } = await addTask(db, { title, dueDayKey, dueTime })
      return {
        message: dueDayKey ? tw('toast.addedFor', { when: whenLabel }) : tw('toast.added'),
        undo,
      }
    },
  }
}
