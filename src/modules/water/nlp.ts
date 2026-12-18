import { db } from '../../core/db/db'
import { formatTime, formatVolume } from '../../core/i18n/format'
import { i18n } from '../../core/i18n/i18n'
import { numberAt } from '../../core/nlp/normalize'
import { logMoment } from '../../core/nlp/parse'
import type { NlpInput, NlpIntent } from '../../core/nlp/types'
import { addWater } from './data/repo'
import LEX from './nlp.tr.json'
import { tw } from './i18n'

const WATER = new Set(LEX.water)
const UNITS: Readonly<Record<string, number>> = LEX.units
const CONTAINERS: Readonly<Record<string, string>> = LEX.containers
const OTHER = new Set(LEX.otherDrinks)

/** Current container sizes, refreshed by the light when containers change (matchers are synchronous). */
export const containerSizes = { glass: 200, bottle: 500 }

export function whenChip(input: NlpInput, at: number): string {
  return input.when ? formatTime(at) : i18n.t('time.now')
}

/**
 * "2 bardak su", "500 ml su", "1,5 litre su", "yarım litre su", "bir şişe su", "su içtim". Needs the word "su" and no
 * other drink ("2 bardak çay" is caffeine).
 */
export function matchWater(input: NlpInput): NlpIntent | null {
  const tokens = input.rest.split(' ')
  if (!tokens.some((t) => WATER.has(t)) || tokens.some((t) => OTHER.has(t))) return null

  let ml: number | null = null
  for (let i = 0; i < tokens.length && ml === null; i++) {
    const n = numberAt(tokens, i)
    const next = tokens[i + (n?.used ?? 0)] ?? ''
    if (n && UNITS[next]) ml = n.value * (UNITS[next] ?? 1)
    else if (n && CONTAINERS[next]) ml = n.value * (CONTAINERS[next] === 'bottle' ? containerSizes.bottle : containerSizes.glass)
    else if (!n && CONTAINERS[tokens[i] ?? '']) ml = CONTAINERS[tokens[i] ?? ''] === 'bottle' ? containerSizes.bottle : containerSizes.glass
  }
  const explicit = ml !== null
  const amount = Math.round(ml ?? containerSizes.glass)
  if (amount <= 0 || amount > 5000) return null

  const at = logMoment(input)
  return {
    moduleId: 'water',
    kind: 'water.add',
    confidence: explicit ? 0.95 : 0.7,
    chips: [tw('title'), formatVolume(amount), whenChip(input, at)],
    save: async () => {
      const { undo } = await addWater(db, amount, { at, source: 'nlp' })
      return { message: tw('added', { amount: formatVolume(amount) }), undo }
    },
  }
}
