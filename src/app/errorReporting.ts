import { db } from '../core/db/db'
import { logError } from '../core/db/repo'

/** Unhandled errors go to the on-device error log only (ARCHITECTURE §20). Never to the console or network. */
export function reportError(error: unknown, context?: string) {
  const err = error instanceof Error ? error : new Error(String(error))
  void logError(db, { message: err.message.slice(0, 500), stack: err.stack?.slice(0, 4000), context }).catch(() => {
    // The database itself may be the problem; nothing else to do.
  })
}

export function installGlobalErrorHandlers() {
  window.addEventListener('error', (e) => reportError(e.error ?? e.message, 'window.onerror'))
  window.addEventListener('unhandledrejection', (e) => reportError(e.reason, 'unhandledrejection'))
}

const CHUNK_RELOAD_KEY = 'beyz:chunkReloadAt'

/**
 * After a deploy, a page still running the old version can ask for lazy chunks that the newly
 * activated service worker has already removed. Reload once to pick up the new version
 * (guarded so a genuinely missing chunk cannot cause a reload loop).
 */
export function installChunkErrorRecovery() {
  window.addEventListener('vite:preloadError', (event) => {
    let last = 0
    try {
      last = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) ?? 0)
      if (Date.now() - last < 10_000) return // already tried; let the route error screen show
      sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()))
    } catch {
      return
    }
    event.preventDefault()
    window.location.reload()
  })
}
