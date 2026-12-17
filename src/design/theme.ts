import type { ThemePreference } from '../core/db/types'

/** localStorage mirror read by public/theme-init.js before first paint. Dexie settings stay the source of truth. */
export const THEME_STORAGE_KEY = 'beyz:theme'

declare global {
  interface Window {
    __beyzApplyTheme?: () => void
  }
}

export function applyThemePreference(pref: ThemePreference) {
  try {
    if (localStorage.getItem(THEME_STORAGE_KEY) !== pref) localStorage.setItem(THEME_STORAGE_KEY, pref)
  } catch {
    // storage unavailable: theme-init falls back to the system theme
  }
  window.__beyzApplyTheme?.()
}
