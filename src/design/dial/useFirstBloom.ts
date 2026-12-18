import { useEffect, useState } from 'react'

/** Last day the flower bloomed — a per-device UI convenience, never data (DESIGN_SYSTEM §6.3). */
const KEY = 'beyz:bloomDay'

/**
 * True on the first Today render of `dayKey`: the app's one orchestrated moment. Reads during the first render,
 * writes after mount (so a StrictMode double render still blooms). Without storage it blooms every time.
 */
export function useFirstBloom(dayKey: string): boolean {
  const [bloom] = useState(() => {
    try {
      return localStorage.getItem(KEY) !== dayKey
    } catch {
      return true
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(KEY, dayKey)
    } catch {
      // storage unavailable: the flower simply blooms again next time
    }
  }, [dayKey])
  return bloom
}
