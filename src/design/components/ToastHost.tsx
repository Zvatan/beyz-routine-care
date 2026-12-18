import { AnimatePresence, m } from 'motion/react'
import { useEffect } from 'react'
import { DURATION, EASE } from '../motion'
import { useToastStore } from './toast'

/**
 * Renders the current toast above the tab bar with an always-present polite live region (DESIGN_SYSTEM §7).
 * `bottomOffset` is a CSS length, so the shell decides where the tab bar ends.
 */
export function ToastHost({ bottomOffset }: { bottomOffset: string }) {
  const current = useToastStore((s) => s.current)
  const dismiss = useToastStore((s) => s.dismiss)

  useEffect(() => {
    if (!current || current.duration === null) return
    const t = setTimeout(() => dismiss(current.id), current.duration)
    return () => clearTimeout(t)
  }, [current, dismiss])

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed inset-x-0 z-40 flex justify-center px-4"
      style={{ bottom: bottomOffset }}
    >
      <AnimatePresence>
        {current && (
          <m.div
            key={current.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: DURATION.base, ease: EASE.standard }}
            className="pointer-events-auto flex min-h-12 w-full max-w-150 items-center gap-3 rounded-md bg-ink py-2 ps-5 pe-2 text-bg"
          >
            <p className="flex-1 text-subhead">{current.message}</p>
            {current.action && (
              <button
                type="button"
                onClick={() => {
                  current.action?.onPress()
                  dismiss(current.id)
                }}
                className="h-11 shrink-0 rounded-full px-3 text-subhead font-semibold text-accent-fill"
              >
                {current.action.label}
              </button>
            )}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}
