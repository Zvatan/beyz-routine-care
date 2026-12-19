import type { LucideIcon } from 'lucide-react'
import { useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { cx } from '../cx'
import { ICON_SIZE, ICON_STROKE } from '../icon'

export interface SwipeAction {
  label: string
  icon: LucideIcon
  tone: 'complete' | 'neutral' | 'danger'
  onPress: () => void
}

/** Action width and the share of the row past which a full swipe runs the outermost action (DESIGN_SYSTEM §7). */
const ACTION_W = 72
const FULL_SHARE = 0.6
const SLOP = 10

const TONE = {
  complete: 'bg-sage-ink text-on-accent',
  neutral: 'bg-surface-2 text-ink',
  danger: 'bg-danger text-on-accent',
} as const

interface SwipeActionsProps {
  children: ReactNode
  /** Revealed by swiping right (complete) */
  leading?: SwipeAction
  /** Revealed by swiping left, inner to outer; a full swipe runs the outermost one */
  trailing?: readonly SwipeAction[]
  className?: string
}

/**
 * List row with swipe actions on both sides (DESIGN_SYSTEM §7 "Kaydırma eylemleri", PRD M04). Vertical scrolling stays
 * native (`touch-action: pan-y`). Every action is also a real button in the tab order that slides into view on focus,
 * so keyboard and VoiceOver users reach the same actions.
 */
export function SwipeActions({ children, leading, trailing = [], className }: SwipeActionsProps) {
  const [offset, setOffset] = useState(0)
  const [dragging, setDragging] = useState(false)
  const row = useRef<HTMLDivElement>(null)
  const start = useRef<{
    x: number
    y: number
    base: number
    horizontal: boolean | null
  } | null>(null)
  const maxRight = leading ? ACTION_W : 0
  const openLeft = trailing.length * ACTION_W

  function down(e: PointerEvent) {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    start.current = {
      x: e.clientX,
      y: e.clientY,
      base: offset,
      horizontal: null,
    }
  }
  function move(e: PointerEvent) {
    const s = start.current
    if (!s) return
    const dx = e.clientX - s.x
    const dy = e.clientY - s.y
    if (s.horizontal === null) {
      if (Math.abs(dx) < SLOP && Math.abs(dy) < SLOP) return
      s.horizontal = Math.abs(dx) > Math.abs(dy)
      if (s.horizontal) {
        ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
        setDragging(true)
      }
    }
    if (!s.horizontal) return
    const next = s.base + dx
    setOffset(
      Math.max(trailing.length ? -(row.current?.offsetWidth ?? 400) : 0, Math.min(leading ? (row.current?.offsetWidth ?? 400) : 0, next)),
    )
  }
  function up() {
    const s = start.current
    start.current = null
    if (!s?.horizontal) return
    setDragging(false)
    const width = row.current?.offsetWidth ?? 400
    if (leading && offset > width * FULL_SHARE) {
      setOffset(0)
      leading.onPress()
      return
    }
    const outer = trailing.at(-1)
    if (outer && offset < -width * FULL_SHARE) {
      setOffset(0)
      outer.onPress()
      return
    }
    if (offset > maxRight / 2) setOffset(maxRight)
    else if (offset < -openLeft / 2 && trailing.length) setOffset(-openLeft)
    else setOffset(0)
  }

  const button = (a: SwipeAction, side: 'start' | 'end', index: number) => {
    const Icon = a.icon
    return (
      <button
        key={a.label}
        type="button"
        aria-label={a.label}
        onClick={() => {
          setOffset(0)
          a.onPress()
        }}
        onFocus={() => setOffset(side === 'start' ? maxRight : -openLeft)}
        onBlur={() => setOffset(0)}
        style={side === 'end' ? { insetInlineEnd: (trailing.length - 1 - index) * ACTION_W } : undefined}
        className={cx(
          'absolute inset-y-0 flex w-18 flex-col items-center justify-center gap-0.5 text-caption font-semibold',
          side === 'start' ? 'start-0' : '',
          TONE[a.tone],
          // Hidden while closed so the colours never show through rounded list corners
          (side === 'start' ? offset <= 0 : offset >= 0) && 'opacity-0',
        )}
      >
        <Icon aria-hidden size={ICON_SIZE.m} strokeWidth={ICON_STROKE} />
        <span aria-hidden className="max-w-full truncate px-1">
          {a.label}
        </span>
      </button>
    )
  }

  return (
    <div ref={row} className={cx('relative overflow-hidden', className)}>
      {leading && button(leading, 'start', 0)}
      {trailing.map((a, i) => button(a, 'end', i))}
      <div
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onClickCapture={(e) => {
          // A tap on an open row closes it instead of opening the item
          if (offset !== 0 && !dragging) {
            e.stopPropagation()
            e.preventDefault()
            setOffset(0)
          }
        }}
        style={{ transform: `translateX(${offset}px)`, touchAction: 'pan-y' }}
        className={cx('relative bg-surface', !dragging && 'transition-transform duration-base ease-standard')}
      >
        {children}
      </div>
    </div>
  )
}
