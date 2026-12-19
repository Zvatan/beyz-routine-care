import { db } from '../../core/db/db'
import { formatDayMonth } from '../../core/i18n/format'
import type { NlpInput, NlpIntent } from '../../core/nlp/types'
import { dayKeyToDate, toDayKey } from '../../core/time'
import { endPeriod, getCycleDay, saveCycleDay, startPeriod } from './data/repo'
import { tw } from './i18n'
import LEX from './nlp.tr.json'
import { symptomLabel, type SymptomId } from './symptoms'

const NOUNS = new Set(LEX.nouns)
const START = new Set(LEX.start)
const END = new Set(LEX.end)
const SPOTTING = new Set(LEX.spotting)
const ADET: readonly string[] = LEX.adetPhrases
const SYMPTOMS = Object.entries(LEX.symptoms as Record<string, SymptomId>).sort((a, b) => b[0].length - a[0].length)

/** "regl oldum", "dün regl başladı", "adetim bitti", "kramp ve baş ağrısı", "lekelenme" (PRD §6.3 "Regl başladı/bitti"). */
export function matchCycle(input: NlpInput): NlpIntent | null {
  const tokens = input.rest.split(' ').filter(Boolean)
  const text = ` ${input.rest} `
  const day = toDayKey(Math.min(input.when?.at ?? input.now, input.now), input.dayStartMinutes)
  const dayLabel = formatDayMonth(dayKeyToDate(day))
  // "adet" alone also means "piece" ("5 adet paket geldi"), so it counts only in these phrases
  const hasNoun = tokens.some((w) => NOUNS.has(w)) || ADET.some((phrase) => text.includes(` ${phrase} `))

  if (hasNoun && tokens.some((w) => START.has(w))) {
    return {
      moduleId: 'cycle',
      kind: 'cycle.start',
      confidence: 0.9,
      chips: [tw('nlp.chip'), tw('nlp.start'), dayLabel],
      save: async () => {
        const r = await startPeriod(db, day)
        return r ? { message: tw('started', { date: dayLabel }), undo: r.undo } : { message: tw('already') }
      },
    }
  }
  if (hasNoun && tokens.some((w) => END.has(w))) {
    return {
      moduleId: 'cycle',
      kind: 'cycle.end',
      confidence: 0.9,
      chips: [tw('nlp.chip'), tw('nlp.end'), dayLabel],
      save: async () => {
        const r = await endPeriod(db, day)
        return r ? { message: tw('ended', { date: dayLabel }), undo: r.undo } : { message: tw('noRunning') }
      },
    }
  }

  const spotting = tokens.some((w) => SPOTTING.has(w))
  // Longest phrases claim their words first; the chips keep the order of the sentence
  const hits: { id: SymptomId; at: number }[] = []
  let rest = text
  for (const [phrase, id] of SYMPTOMS) {
    const at = rest.indexOf(` ${phrase} `)
    if (at < 0) continue
    rest = rest.slice(0, at + 1) + ' '.repeat(phrase.length) + rest.slice(at + 1 + phrase.length)
    if (!hits.some((h) => h.id === id)) hits.push({ id, at })
  }
  const found = hits.sort((a, b) => a.at - b.at).map((h) => h.id)
  if (!spotting && !found.length) return null
  return {
    moduleId: 'cycle',
    kind: 'cycle.day',
    confidence: 0.7,
    chips: [tw('nlp.chip'), ...(spotting ? [tw('flows.spotting')] : []), ...found.map(symptomLabel), dayLabel],
    save: async () => {
      const existing = await getCycleDay(db, day)
      const undo = await saveCycleDay(db, day, {
        flow: spotting ? 'spotting' : existing?.flow,
        symptoms: [...new Set([...(existing?.symptoms ?? []), ...found])],
        discharge: existing?.discharge,
        note: existing?.note,
      })
      return { message: tw('saved'), undo }
    },
  }
}
