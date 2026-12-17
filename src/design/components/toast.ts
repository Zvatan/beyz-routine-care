import { create } from 'zustand'

export interface ToastAction {
  label: string
  onPress: () => void
}

export interface ToastItem {
  id: number
  message: string
  action?: ToastAction
  /** ms; null = stays until dismissed (e.g. "Yeni sürüm hazır") */
  duration: number | null
}

interface ToastState {
  current: ToastItem | null
  show: (message: string, options?: { action?: ToastAction; duration?: number | null }) => number
  dismiss: (id?: number) => void
}

export const TOAST_DURATION_MS = 4000

let nextId = 1

/** One toast at a time (DESIGN_SYSTEM §7): a new one replaces the current. Transient UI state → Zustand. */
export const useToastStore = create<ToastState>((set, get) => ({
  current: null,
  show: (message, options = {}) => {
    const id = nextId++
    set({ current: { id, message, action: options.action, duration: options.duration === undefined ? TOAST_DURATION_MS : options.duration } })
    return id
  },
  dismiss: (id) => {
    const cur = get().current
    if (cur && (id === undefined || cur.id === id)) set({ current: null })
  },
}))

/** Imperative helper for event handlers: `toast('Silindi', { action: { label: 'Geri al', onPress } })`. */
export const toast = (...args: Parameters<ToastState['show']>) => useToastStore.getState().show(...args)
