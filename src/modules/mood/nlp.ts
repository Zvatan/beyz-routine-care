import { db } from '../../core/db/db'
import { toNumber } from '../../core/nlp/normalize'
import { logMoment } from '../../core/nlp/parse'
import type { NlpInput, NlpIntent } from '../../core/nlp/types'
import { addMood } from './data/repo'
import { tw } from './i18n'
import LEX from './nlp.tr.json'

const MOOD = new Set(LEX.moodWords)
const ENERGY = new Set(LEX.energyWords)

/** First 1–5 number after a keyword set, within two words ("ruh halim 4", "enerji: 2"). */
function scoreAfter(tokens: readonly string[], words: ReadonlySet<string>): number | null {
  for (let i = 0; i < tokens.length; i++) {
    if (!words.has(tokens[i] ?? '')) continue
    for (let k = i + 1; k <= i + 3 && k < tokens.length; k++) {
      const n = toNumber(tokens[k])
      if (n !== null && Number.isInteger(n) && n >= 1 && n <= 5) return n
      if (!words.has(tokens[k] ?? '')) break
    }
  }
  return null
}

const labelKey = (n: number) => String(n) as '1' | '2' | '3' | '4' | '5'

/** "ruh halim 4", "enerji 2", "ruh halim 3 enerjim 4" → one entry; what was not said stays empty (never invented). */
export function matchMood(input: NlpInput): NlpIntent | null {
  const tokens = input.rest.split(' ')
  const mood = scoreAfter(tokens, MOOD)
  const energy = scoreAfter(tokens, ENERGY)
  if (mood === null && energy === null) return null
  const at = logMoment(input)
  const chips = [tw('short')]
  if (mood !== null) chips.push(`${tw('mood')}: ${tw(`moods.${labelKey(mood)}`)}`)
  if (energy !== null) chips.push(`${tw('energy')}: ${tw(`energies.${labelKey(energy)}`)}`)
  return {
    moduleId: 'mood',
    kind: 'mood.add',
    confidence: 0.9,
    chips,
    save: async () => {
      const { undo } = await addMood(db, { mood: mood ?? undefined, energy: energy ?? undefined, emotions: [], contexts: [], at }, 'nlp')
      return {
        message: mood !== null ? tw('savedValue', { label: tw(`moods.${labelKey(mood)}`) }) : tw('energySaved', { label: tw(`energies.${labelKey(energy ?? 3)}`) }),
        undo,
      }
    },
  }
}
