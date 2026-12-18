import { X } from 'lucide-react'
import { AnimatePresence, animate, m, useIsPresent, useMotionValue, useReducedMotion } from 'motion/react'
import {
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { cx } from '../cx'
import { DURATION, EASE, FADE_REDUCED, SPRING } from '../motion'
import { IconButton } from './Button'
import { isSheetInHistory, popSheetHistory, pushSheetHistory, useSheetStack } from './sheetStack'

export type SheetDetent = 'content' | 'medium' | 'large'

// DESIGN_SYSTEM §7: as tall as the content / medium (50%) / large (92%)
const DETENT: Record<SheetDetent, string> = {
  content: 'max-h-[92dvh]',
  medium: 'h-[50dvh]',
  large: 'h-[92dvh]',
}

/** Dismiss when dragged down past this share of the sheet height, or flicked faster than this (px/ms). */
const DISMISS_RATIO = 0.3
const DISMISS_VELOCITY = 0.8

export interface SheetProps {
  open: boolean
  onClose: () => void
  title: string
  detent?: SheetDetent
  children: ReactNode
  /** Sticky area under the scrolling body (primary action) */
  footer?: ReactNode
}

/**
 * Bottom sheet: drag or flick down to close, focus trapped inside, background inert, back gesture closes it,
 * lifted above the keyboard via visualViewport. Max two stacked.
 */
export function Sheet({ open, ...rest }: SheetProps) {
  return createPortal(<AnimatePresence>{open && <SheetPanel {...rest} />}</AnimatePresence>, document.body)
}

function useKeyboardInset(): number {
  const [inset, setInset] = useState(0)
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const update = () => setInset(Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)))
    vv.addEventListener('resize', update)
    vv.addEventListener('scroll', update)
    update()
    return () => {
      vv.removeEventListener('resize', update)
      vv.removeEventListener('scroll', update)
    }
  }, [])
  return inset
}

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

function SheetPanel({ onClose, title, detent = 'content', children, footer }: Omit<SheetProps, 'open'>) {
  const { t } = useTranslation()
  const id = useId()
  const titleId = `${id}-title`
  const panelRef = useRef<HTMLDivElement>(null)
  const isPresent = useIsPresent()
  const reduced = useReducedMotion()
  const keyboardInset = useKeyboardInset()
  const stack = useSheetStack((s) => s.stack)
  const isTop = stack[stack.length - 1] === id
  // A lower sheet in the stack is inert; a sheet not registered yet (first render) must stay focusable.
  const isCovered = stack.includes(id) && !isTop
  const y = useMotionValue(0)
  const onPopState = useEffectEvent(() => {
    if (!isSheetInHistory(id)) onClose()
  })

  // Register, push a history entry, move focus in. Undo all of it as soon as the exit starts.
  useEffect(() => {
    if (!isPresent) return
    const previouslyFocused = document.activeElement as HTMLElement | null
    useSheetStack.getState().push(id)
    pushSheetHistory(id)
    panelRef.current?.focus({ preventScroll: true })

    const listener = () => onPopState()
    window.addEventListener('popstate', listener)
    return () => {
      window.removeEventListener('popstate', listener)
      useSheetStack.getState().remove(id)
      popSheetHistory(id)
      previouslyFocused?.focus?.({ preventScroll: true })
    }
  }, [id, isPresent])

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (isCovered) return
    if (e.key === 'Escape') {
      e.stopPropagation()
      onClose()
      return
    }
    if (e.key !== 'Tab' || !panelRef.current) return
    const focusables = [...panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)]
    const first = focusables[0]
    const last = focusables[focusables.length - 1]
    if (!first || !last) {
      e.preventDefault()
      return
    }
    if (e.shiftKey && (document.activeElement === first || document.activeElement === panelRef.current)) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault()
      first.focus()
    }
  }

  // ---- drag to dismiss (handle + header only, so the body scrolls normally) ----
  const drag = useRef<{ startY: number; lastY: number; lastT: number; velocity: number } | null>(null)

  function onPointerDown(e: ReactPointerEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement).closest('button')) return
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { startY: e.clientY, lastY: e.clientY, lastT: e.timeStamp, velocity: 0 }
  }

  function onPointerMove(e: ReactPointerEvent<HTMLDivElement>) {
    const d = drag.current
    if (!d) return
    const dy = e.clientY - d.startY
    const dt = Math.max(1, e.timeStamp - d.lastT)
    d.velocity = (e.clientY - d.lastY) / dt
    d.lastY = e.clientY
    d.lastT = e.timeStamp
    // Resist upward drags (rubber band), follow downward drags 1:1
    y.set(dy >= 0 ? dy : dy / 6)
  }

  function onPointerUp() {
    const d = drag.current
    drag.current = null
    if (!d) return
    const height = panelRef.current?.offsetHeight ?? 1
    if (y.get() > height * DISMISS_RATIO || d.velocity > DISMISS_VELOCITY) onClose()
    else void animate(y, 0, SPRING.sheet)
  }

  const variants = reduced
    ? { hidden: { opacity: 0 }, shown: { opacity: 1 } }
    : { hidden: { y: '100%' }, shown: { y: 0 } }

  return (
    <div className="fixed inset-0 z-50" onKeyDown={onKeyDown}>
      <m.div
        aria-hidden
        className="absolute inset-0 bg-scrim"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={reduced ? FADE_REDUCED : { duration: DURATION.base, ease: EASE.standard }}
        onClick={onClose}
      />
      <m.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        inert={isCovered && isPresent ? true : undefined}
        variants={variants}
        initial="hidden"
        animate="shown"
        exit="hidden"
        transition={reduced ? FADE_REDUCED : SPRING.sheet}
        style={{ y: reduced ? 0 : y, bottom: keyboardInset }}
        className={cx(
          'absolute inset-x-0 mx-auto flex w-full max-w-150 flex-col rounded-t-xl bg-surface shadow-sheet outline-none',
          DETENT[detent],
        )}
      >
        <div
          className="shrink-0 cursor-grab touch-none select-none active:cursor-grabbing"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <div aria-hidden className="mx-auto mt-1.5 h-1.25 w-9 rounded-full bg-hairline" />
          <div className="flex items-center gap-2 ps-5 pe-2 pt-2">
            <h2 id={titleId} className="flex-1 font-display text-title-2 text-ink">
              {title}
            </h2>
            <IconButton icon={X} label={t('common.close')} tone="muted" onClick={onClose} />
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-2 pb-5">{children}</div>
        {footer && <div className="shrink-0 px-5 pt-2 pb-[max(16px,env(safe-area-inset-bottom))]">{footer}</div>}
        {!footer && <div aria-hidden className="pb-safe" />}
      </m.div>
    </div>
  )
}
