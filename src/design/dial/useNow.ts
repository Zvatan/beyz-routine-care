import { useEffect, useState } from 'react'

/**
 * Current time, refreshed on each minute boundary and whenever the app returns to the foreground
 * (DESIGN_SYSTEM §6.1: the now hand updates once a minute, without animation).
 */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const schedule = () => {
      const d = new Date()
      timer = setTimeout(
        () => {
          setNow(new Date())
          schedule()
        },
        60_000 - (d.getSeconds() * 1000 + d.getMilliseconds()),
      )
    }
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return
      clearTimeout(timer)
      setNow(new Date())
      schedule()
    }
    schedule()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])
  return now
}
