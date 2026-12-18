import { db } from '../../core/db/db'
import type { CaffeineDrinkRecord } from '../../core/db/types'
import { formatTime } from '../../core/i18n/format'
import { i18n } from '../../core/i18n/i18n'
import { foldForSearch } from '../../core/i18n/text'
import { numberAt } from '../../core/nlp/normalize'
import { logMoment } from '../../core/nlp/parse'
import type { NlpInput, NlpIntent } from '../../core/nlp/types'
import { addCaffeine } from './data/repo'
import { servingMg } from './domain/caffeine'
import { tw } from './i18n'
import LEX from './nlp.tr.json'

/** The stored drinks (names and mg may be edited), refreshed by the light; matchers are synchronous. */
export const drinkCache: { drinks: CaffeineDrinkRecord[]; dailyLimitMg: number } = { drinks: [], dailyLimitMg: 400 }

const COUNTERS = new Set(LEX.counters)

interface Hit {
  drink: CaffeineDrinkRecord
  /** Token index where the phrase starts */
  at: number
  length: number
  generic: boolean
  double: boolean
}

/** Finds the longest drink phrase in the tokens: library phrases first, then the user's own drink names. */
function findDrink(tokens: readonly string[]): Hit | null {
  const byId = new Map(drinkCache.drinks.map((d) => [d.id, d]))
  // Library phrases match the normalised tokens; the user's own names match folded tokens (accents optional)
  const candidates: { phrase: string[]; drink: CaffeineDrinkRecord; generic: boolean; double: boolean; folded: boolean }[] = []
  for (const entry of LEX.drinks) {
    const drink = byId.get(entry.id)
    if (!drink) continue
    for (const phrase of entry.phrases) {
      candidates.push({ phrase: phrase.split(' '), drink, generic: !!entry.generic?.includes(phrase), double: !!entry.double?.includes(phrase), folded: false })
    }
  }
  for (const drink of drinkCache.drinks.filter((d) => !d.isBuiltIn)) {
    candidates.push({ phrase: foldForSearch(drink.name).split(' '), drink, generic: false, double: false, folded: true })
  }
  candidates.sort((a, b) => b.phrase.length - a.phrase.length)
  const folded = tokens.map(foldForSearch)
  for (const c of candidates) {
    const target = c.folded ? folded : tokens
    for (let i = 0; i + c.phrase.length <= target.length; i++) {
      if (c.phrase.every((w, k) => target[i + k] === w)) {
        return { drink: c.drink, at: i, length: c.phrase.length, generic: c.generic, double: c.double }
      }
    }
  }
  return null
}

/** "türk kahvesi", "14:30 filtre kahve", "2 çay", "iki fincan kahve", "duble espresso". */
export function matchCaffeine(input: NlpInput): NlpIntent | null {
  const tokens = input.rest.split(' ')
  const hit = findDrink(tokens)
  if (!hit) return null
  // A count just before the drink, optionally with a counter word: "2 çay", "iki fincan kahve"
  let servings = hit.double ? 2 : 1
  for (const start of [hit.at - 1, hit.at - 2]) {
    const n = numberAt(tokens, start)
    if (n && (start + n.used === hit.at || (COUNTERS.has(tokens[start + n.used] ?? '') && start + n.used + 1 === hit.at))) {
      servings = n.value * (hit.double ? 2 : 1)
      break
    }
  }
  if (servings <= 0 || servings > 10) return null
  const at = logMoment(input)
  const mg = servingMg(hit.drink.mgPerServing, servings)
  return {
    moduleId: 'caffeine',
    kind: 'caffeine.add',
    confidence: hit.generic ? 0.6 : 0.92,
    chips: [tw('title'), servings === 1 ? hit.drink.name : `${servings} × ${hit.drink.name}`, tw('mg', { value: mg }), input.when ? formatTime(at) : i18n.t('time.now')],
    save: async () => {
      const r = await addCaffeine(db, hit.drink, { servings, at, source: 'nlp', dailyLimitMg: drinkCache.dailyLimitMg })
      const note = r.notes[0]
      return { message: note ? tw(`notes.${note}`) : tw('added', { name: hit.drink.name, mg: r.mg }), undo: r.undo }
    },
  }
}
