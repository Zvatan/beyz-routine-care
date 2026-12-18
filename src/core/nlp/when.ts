import LEX from './lexicon.tr.json'
import { numberAt } from './normalize'
import type { ParsedWhen } from './types'

const MIN = 60_000
const DAYS: Readonly<Record<string, number>> = LEX.days
const DAY_PHRASES: Readonly<Record<string, number>> = LEX.dayPhrases
const WEEKDAYS = Object.entries(LEX.weekdays as Record<string, number>).sort((a, b) => b[0].length - a[0].length)
const MONTHS = Object.entries(LEX.months as Record<string, number>).sort((a, b) => b[0].length - a[0].length)
const PARTS = Object.entries(LEX.partsOfDay as Record<string, number>).sort((a, b) => b[0].length - a[0].length)
const UNITS: Readonly<Record<string, number>> = LEX.units
const LOCATIVE = new Set<string>(LEX.locative)

/** Token that is a word followed by one of the allowed suffixes ("cumaya", "ocakta", "salı"). */
function stem(token: string, words: [string, number][], suffixes: readonly string[]): number | null {
  for (const [word, value] of words) {
    if (token.startsWith(word) && suffixes.includes(token.slice(word.length))) return value
  }
  return null
}

const CLOCK = /^(\d{1,2})[:.](\d{2})$/

/**
 * Finds one date and/or time expression in normalised tokens (ARCHITECTURE §14): bugün / yarın / dün / öbür gün,
 * weekdays with suffixes ("cumaya"), "12 ocak", clock times ("14:30", "saat 9", "10 da"), parts of the day ("akşam"),
 * and relative moments ("2 saat sonra", "yarım saat önce"). Without a time the clock of `now` is kept.
 */
export function parseWhen(tokens: readonly string[], now: number): ParsedWhen | null {
  const used = new Set<number>()
  const today = new Date(now)
  let dayOffset: number | null = null
  let date: { month: number; day: number } | null = null
  let minutes: number | null = null

  // Relative moments are complete on their own
  for (let i = 0; i < tokens.length; i++) {
    const n = numberAt(tokens, i)
    if (!n) continue
    const unit = UNITS[tokens[i + n.used] ?? '']
    const dir = tokens[i + n.used + 1]
    if (unit && (dir === LEX.after || dir === LEX.before)) {
      const sign = dir === LEX.after ? 1 : -1
      const span = Array.from({ length: n.used + 2 }, (_, k) => i + k)
      return { at: now + sign * n.value * unit * MIN, hasTime: true, text: span.map((k) => tokens[k]).join(' ') }
    }
  }

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i] ?? ''
    const pair = `${t} ${tokens[i + 1] ?? ''}`
    if (dayOffset === null && DAY_PHRASES[pair] !== undefined) {
      dayOffset = DAY_PHRASES[pair] ?? 0
      used.add(i).add(i + 1)
      continue
    }
    if (dayOffset === null && DAYS[t] !== undefined) {
      dayOffset = DAYS[t] ?? 0
      used.add(i)
      continue
    }
    if (dayOffset === null && date === null) {
      const wd = stem(t, WEEKDAYS, LEX.weekdaySuffixes)
      if (wd !== null) {
        dayOffset = (wd - today.getDay() + 7) % 7
        used.add(i)
        // "cuma günü"
        if (tokens[i + 1] === 'günü') used.add(i + 1) // structure-ignore: Turkish word
        continue
      }
      const month = /^\d{1,2}$/.test(t) ? stem(tokens[i + 1] ?? '', MONTHS, LEX.monthSuffixes) : null
      if (month !== null) {
        date = { month, day: Number(t) }
        used.add(i).add(i + 1)
        continue
      }
    }
    if (minutes === null) {
      const clock = CLOCK.exec(t)
      if (clock) {
        minutes = Number(clock[1]) * 60 + Number(clock[2])
        used.add(i)
        if (LOCATIVE.has(tokens[i + 1] ?? '')) used.add(i + 1)
        continue
      }
      if (t === LEX.hourWord && /^\d{1,2}$/.test(tokens[i + 1] ?? '')) {
        minutes = Number(tokens[i + 1]) * 60
        used.add(i).add(i + 1)
        if (LOCATIVE.has(tokens[i + 2] ?? '')) used.add(i + 2)
        continue
      }
      if (/^\d{1,2}$/.test(t) && LOCATIVE.has(tokens[i + 1] ?? '') && Number(t) < 24) {
        minutes = Number(t) * 60
        used.add(i).add(i + 1)
        continue
      }
      const part = PARTS.find(([words]) => {
        const span = words.split(' ')
        return span.every((w, k) => tokens[i + k] === w || (k === span.length - 1 && LOCATIVE.has((tokens[i + k] ?? '').slice(w.length)) && (tokens[i + k] ?? '').startsWith(w)))
      })
      if (part) {
        minutes = part[1]
        part[0].split(' ').forEach((_, k) => used.add(i + k))
      }
    }
  }

  if (dayOffset === null && date === null && minutes === null) return null

  let target: Date
  if (date) {
    target = new Date(today.getFullYear(), date.month - 1, date.day)
    // A date already behind us means next year ("12 ocak" said in December)
    if (target.getTime() < new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) {
      target = new Date(today.getFullYear() + 1, date.month - 1, date.day)
    }
  } else {
    target = new Date(today.getFullYear(), today.getMonth(), today.getDate() + (dayOffset ?? 0))
  }
  const clock = minutes ?? today.getHours() * 60 + today.getMinutes()
  const at = new Date(target.getFullYear(), target.getMonth(), target.getDate(), 0, clock).getTime()
  const text = [...used].sort((a, b) => a - b).map((k) => tokens[k]).join(' ')
  return { at, hasTime: minutes !== null, text }
}
