import { normalize, tokenize, without } from './normalize'
import type { NlpInput, NlpIntent, NlpMatcher } from './types'
import { parseWhen } from './when'

/** Builds the normalised input every matcher receives (ARCHITECTURE §14). */
export function buildInput(raw: string, now: number, dayStartMinutes: number): NlpInput {
  const norm = normalize(raw)
  const tokens = tokenize(norm)
  const when = parseWhen(tokens, now)
  return { raw, norm, tokens, rest: when ? without(norm, when.text) : norm, when, now, dayStartMinutes }
}

/**
 * Runs the enabled modules' matchers and returns their intents, most confident first. Nothing is saved here: the
 * caller shows the intents as preview chips and saves only after the user confirms (PRD X02).
 */
export function parseQuickAdd(raw: string, now: number, dayStartMinutes: number, matchers: readonly NlpMatcher[]): NlpIntent[] {
  if (!raw.trim()) return []
  const input = buildInput(raw, now, dayStartMinutes)
  const intents: NlpIntent[] = []
  for (const match of matchers) {
    const intent = match(input)
    if (intent) intents.push(intent)
  }
  return intents.sort((a, b) => b.confidence - a.confidence)
}

/** A log moment from the parsed text: the named time, else now. Logs never land in the future. */
export function logMoment(input: NlpInput): number {
  const at = input.when?.at ?? input.now
  return at > input.now ? input.now : at
}
