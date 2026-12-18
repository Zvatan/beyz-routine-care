import { create } from 'zustand'

/** At most two sheets on top of each other (DESIGN_SYSTEM §7). */
export const MAX_SHEETS = 2

interface SheetStackState {
  stack: string[]
  push: (id: string) => void
  remove: (id: string) => void
}

/**
 * While any sheet is open the app behind it (#root) is inert: no focus, no taps, hidden from VoiceOver.
 * Set synchronously here so focus can return to the trigger in the same tick the sheet closes.
 */
function setBackgroundInert(inert: boolean) {
  const root = typeof document === 'undefined' ? null : document.getElementById('root')
  if (root) root.inert = inert
}

/** Which sheets are open, bottom → top. Only the top sheet traps focus and handles Escape. */
export const useSheetStack = create<SheetStackState>((set, get) => ({
  stack: [],
  push: (id) => {
    if (!get().stack.includes(id)) set({ stack: [...get().stack, id].slice(-MAX_SHEETS) })
    setBackgroundInert(true)
  },
  remove: (id) => {
    const stack = get().stack.filter((x) => x !== id)
    set({ stack })
    setBackgroundInert(stack.length > 0)
  },
}))

// ---------- History integration ----------
// Opening a sheet pushes a history entry (same URL), so the browser/Android back gesture closes the sheet
// instead of leaving the page. React Router's own state (idx/key/usr) is preserved on the entry.

interface SheetHistoryState {
  __sheets?: string[]
  [key: string]: unknown
}

const currentState = (): SheetHistoryState => (window.history.state as SheetHistoryState | null) ?? {}

/**
 * Pops are deferred by one task: a sheet that unmounts and mounts again at once (StrictMode's double effect, an
 * immediate reopen) cancels its pending pop and keeps its entry, instead of racing an asynchronous history.back() —
 * WebKit resolved that traversal past the re-pushed entry, which closed the freshly reopened sheet.
 */
const pendingPops = new Map<string, ReturnType<typeof setTimeout>>()

export function pushSheetHistory(id: string) {
  const pending = pendingPops.get(id)
  if (pending !== undefined) {
    clearTimeout(pending)
    pendingPops.delete(id)
    if (isSheetInHistory(id)) return
  }
  const state = currentState()
  window.history.pushState({ ...state, __sheets: [...(state.__sheets ?? []), id] }, '')
}

export function isSheetInHistory(id: string): boolean {
  return (currentState().__sheets ?? []).includes(id)
}

/** Called when a sheet closes from the UI: drop its history entry if it is still the current one. */
export function popSheetHistory(id: string) {
  pendingPops.set(
    id,
    setTimeout(() => {
      pendingPops.delete(id)
      const sheets = currentState().__sheets ?? []
      if (sheets[sheets.length - 1] === id) window.history.back()
    }, 0),
  )
}
