import { Trash } from 'lucide-react'
import { useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { cx } from '../cx'
import { ICON_SIZE, ICON_STROKE } from '../icon'

/** Width of the revealed delete button and the distances that open it or delete outright (CSS px). */
const ACTION_W = 88
const OPEN_AT = 44
const DELETE_AT = 200
/** Movement before a gesture is treated as a horizontal swipe (vertical scrolling wins below this) */
const SLOP = 10

interface SwipeRowProps {
  children: ReactNode
  /** Delete action: shown when swiped left, or when the button gets keyboard focus */
  onDelete: () => void
  deleteLabel: string
  deleteText: string
  className?: string
}

/**
 * List row with iOS-style swipe-to-delete (PRD X03): swipe left to reveal "Sil", or swipe all the way to delete.
 * Vertical scrolling stays native (`touch-action: pan-y`). The delete button is a real button in the tab order — it
 * slides in when focused, so keyboard and screen-reader users have the same action.
 */
export function SwipeRow({ children, onDelete, deleteLabel, deleteText, className }: SwipeRowProps) {
  const [offset, setOffset] = useState(0)
  const [dragging, setDragging] = useState(false)
  const start = useRef<{ x: number; y: number; base: number; horizontal: boolean | null } | null>(null)

  function down(e: PointerEvent) {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    start.current = { x: e.clientX, y: e.clientY, base: offset, horizontal: null }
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
    setOffset(Math.min(0, s.base + dx))
  }
  function up() {
    const s = start.current
    start.current = null
    if (!s?.horizontal) return
    setDragging(false)
    if (offset <= -DELETE_AT) {
      setOffset(0)
      onDelete()
    } else setOffset(offset <= -OPEN_AT ? -ACTION_W : 0)
  }

  return (
    <div className={cx('relative overflow-hidden', className)}>
      <button
        type="button"
        aria-label={deleteLabel}
        onClick={onDelete}
        onFocus={() => setOffset(-ACTION_W)}
        onBlur={() => setOffset(0)}
        // Hidden while closed, so its colour never shows through the rounded corners of the list
        className={cx('absolute inset-y-0 end-0 flex w-22 flex-col items-center justify-center gap-0.5 bg-danger text-footnote font-semibold text-on-accent', offset === 0 && 'opacity-0')}
      >
        <Trash aria-hidden size={ICON_SIZE.m} strokeWidth={ICON_STROKE} />
        {deleteText}
      </button>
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
