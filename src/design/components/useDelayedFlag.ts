import { useEffect, useState } from 'react'

/** Skeletons only appear for work that takes longer than 150 ms (DESIGN_SYSTEM §7). */
export const SKELETON_DELAY_MS = 150

/** false until `delayMs` has passed since mount. */
export function useDelayedFlag(delayMs: number = SKELETON_DELAY_MS): boolean {
  const [shown, setShown] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setShown(true), delayMs)
    return () => clearTimeout(t)
  }, [delayMs])
  return shown
}
