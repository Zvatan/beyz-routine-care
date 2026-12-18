import { trLower } from '../i18n/text'
import LEX from './lexicon.tr.json'

/**
 * Apostrophe-like characters (U+2019, U+2018, U+02BC, backtick, acute accent, ASCII quote), built from code points so
 * source scanners never mistake them for quotes.
 */
const APOSTROPHES = new RegExp(`[${String.fromCharCode(0x2019, 0x2018, 0x2bc, 0x60, 0xb4, 0x27)}]`, 'g')

/**
 * Normalisation (ARCHITECTURE §14): Turkish lower case (İ → i, I → ı), any apostrophe becomes a space so suffixes split
 * off ("10'da" → "10 da", "Cumartesi'ye" → "cumartesi ye"), punctuation between words becomes a space, decimal commas
 * and clock separators inside numbers stay ("1,5", "14:30", "23:40-07:10").
 */
export function normalize(text: string): string {
  return trLower(text)
    .replace(APOSTROPHES, ' ')
    .replace(/(\d)\s*[-–—]\s*(\d)/g, '$1-$2')
    .replace(/(?<!\d)[,;!?]|[,;!?](?!\d)/g, ' ')
    .replace(/(?<!\d)\.|\.(?!\d)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export const tokenize = (norm: string) => (norm ? norm.split(' ') : [])

const WORD_NUMBERS: Readonly<Record<string, number>> = LEX.numbers

/** "2", "1,5", "0.5", "iki", "yarım" → number; anything else → null. */
export function toNumber(token: string | undefined): number | null {
  if (!token) return null
  if (/^\d+([.,]\d+)?$/.test(token)) return Number(token.replace(',', '.'))
  return WORD_NUMBERS[token] ?? null
}

/** Number at `tokens[i]`, a following "buçuk" adding a half ("bir buçuk" = 1.5). Returns the value and tokens used. */
export function numberAt(tokens: readonly string[], i: number): { value: number; used: number } | null {
  const value = toNumber(tokens[i])
  if (value === null) return null
  if (tokens[i + 1] === LEX.half) return { value: value + 0.5, used: 2 }
  return { value, used: 1 }
}

/** Removes the first word-aligned occurrence of `part` from `text`, collapsing spaces. */
export function without(text: string, part: string): string {
  if (!part) return text
  const i = ` ${text} `.indexOf(` ${part} `)
  if (i < 0) return text
  return `${text.slice(0, i)} ${text.slice(i + part.length)}`.replace(/\s+/g, ' ').trim()
}
