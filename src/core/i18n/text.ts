import { LOCALE } from './i18n'

/** Turkish-aware lower case: İ → i, I → ı. */
export const trLower = (s: string) => s.toLocaleLowerCase(LOCALE)

/** Turkish-aware upper case: i → İ, ı → I. */
export const trUpper = (s: string) => s.toLocaleUpperCase(LOCALE)

const FOLD: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' } // structure-ignore: letter table, not UI text
const MAX_TOKENS = 500

/**
 * Folds Turkish text for search (DATABASE §8): tr lower case → strip diacritics (ç ğ ı i̇ ö ş ü → c g i i o s u).
 * "Günlük" and "gunluk", "İstanbul" and "istanbul" become identical.
 */
export function foldForSearch(text: string): string {
  return trLower(text)
    .replace(/[çğıöşü]/g, (ch) => FOLD[ch] ?? ch) // structure-ignore: letter table
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
}

/** Search tokens: folded, split on anything that is not a letter or digit, unique, ≥ 2 chars, at most 500. */
export function normalizeForSearch(text: string): string[] {
  const tokens = new Set<string>()
  for (const token of foldForSearch(text).split(/[^\p{L}\p{N}]+/u)) {
    if (token.length >= 2) tokens.add(token)
    if (tokens.size >= MAX_TOKENS) break
  }
  return [...tokens]
}
