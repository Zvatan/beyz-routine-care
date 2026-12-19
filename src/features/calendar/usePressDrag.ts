import { useEffect, useRef, type MouseEvent, type PointerEvent } from 'react'

/** DESIGN_SYSTEM §9: a drag starts after holding 250 ms within 5 px, so it never fights vertical scrolling. */
const HOLD_MS = 250
const TOLERANCE_PX = 5
/** Near the top or bottom edge the page scrolls by itself while dragging, so any hour can be reached */
const EDGE_PX = 96
const EDGE_SPEED = 14

export interface DragPoint {
  clientX: number
  clientY: number
  dx: number
  dy: number
}

interface Options {
  enabled?: boolean
  onStart?: (p: DragPoint) => void
  onMove?: (p: DragPoint) => void
  onEnd: (p: DragPoint) => void
  onCancel?: () => void
}

/**
 * Press-and-hold drag for the planner (PRD M03). A quick tap stays a tap (the element's click still fires), a move before
 * the hold is a scroll, and once the drag is live the page stops scrolling (a non-passive touchmove listener) until the
 * finger lifts. Returns pointer handlers to spread on the draggable element.
 */
export function usePressDrag({ enabled = true, onStart, onMove, onEnd, onCancel }: Options) {
  const state = useRef<{ x: number; y: number; id: number; timer: number; active: boolean; el: HTMLElement } | null>(null)
  const dragging = useRef(false)
  const edge = useRef<{ y: number; frame: number | null }>({ y: 0, frame: null })

  // Scrolls while the finger rests near an edge; the drop position is read from live rects, so scrolling is safe
  const tick = () => {
    const y = edge.current.y
    const dir = y < EDGE_PX ? -1 : y > window.innerHeight - EDGE_PX ? 1 : 0
    if (!dragging.current || dir === 0) {
      edge.current.frame = null
      return
    }
    window.scrollBy(0, dir * EDGE_SPEED)
    edge.current.frame = window.requestAnimationFrame(tick)
  }

  useEffect(() => {
    const block = (e: TouchEvent) => {
      if (dragging.current) e.preventDefault()
    }
    document.addEventListener('touchmove', block, { passive: false })
    return () => document.removeEventListener('touchmove', block)
  }, [])

  const point = (e: PointerEvent): DragPoint => {
    const s = state.current
    return { clientX: e.clientX, clientY: e.clientY, dx: s ? e.clientX - s.x : 0, dy: s ? e.clientY - s.y : 0 }
  }

  const clear = () => {
    const s = state.current
    if (s) window.clearTimeout(s.timer)
    state.current = null
    dragging.current = false
    if (edge.current.frame !== null) window.cancelAnimationFrame(edge.current.frame)
    edge.current.frame = null
  }

  return {
    /** True while a drag is live — callers use it to swallow the click that ends a drag */
    isDragging: () => dragging.current,
    handlers: {
      onPointerDown(e: PointerEvent<HTMLElement>) {
        if (!enabled || (e.pointerType === 'mouse' && e.button !== 0)) return
        const el = e.currentTarget
        const start = { x: e.clientX, y: e.clientY }
        const timer = window.setTimeout(() => {
          const s = state.current
          if (!s) return
          s.active = true
          dragging.current = true
          try {
            el.setPointerCapture(s.id)
          } catch {
            // the pointer is already gone: the drag ends on the next event
          }
          onStart?.({ clientX: s.x, clientY: s.y, dx: 0, dy: 0 })
        }, HOLD_MS)
        state.current = { ...start, id: e.pointerId, timer, active: false, el }
      },
      onPointerMove(e: PointerEvent<HTMLElement>) {
        const s = state.current
        if (!s) return
        if (!s.active) {
          if (Math.hypot(e.clientX - s.x, e.clientY - s.y) > TOLERANCE_PX) clear()
          return
        }
        edge.current.y = e.clientY
        if (edge.current.frame === null) edge.current.frame = window.requestAnimationFrame(tick)
        onMove?.(point(e))
      },
      onPointerUp(e: PointerEvent<HTMLElement>) {
        const s = state.current
        if (s?.active) onEnd(point(e))
        // Keep the flag for the click that follows this pointerup, then reset
        window.setTimeout(clear, 0)
        if (s) window.clearTimeout(s.timer)
      },
      onPointerCancel() {
        if (state.current?.active) onCancel?.()
        clear()
      },
      onContextMenu(e: MouseEvent<HTMLElement>) {
        if (enabled) e.preventDefault()
      },
    },
  }
}
