import { lazy, Suspense, useRef, useState, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { ErrorBoundary } from '../../app/ErrorBoundary'
import type { WidgetSize } from '../../core/db/types'
import type { DayKey } from '../../core/time'
import { SectionTitle } from '../../design/components/SectionTitle'
import { cx } from '../../design/cx'
import type { Widgets } from './useWidgets'

// dnd-kit lives only in the editor chunk (first-page budget, ARCHITECTURE §19)
const WidgetEditor = lazy(() => import('./WidgetEditor'))

const SIZE_CLASS: Record<WidgetSize, string> = {
  S: 'col-span-1 min-h-36',
  M: 'col-span-2 min-h-36',
  L: 'col-span-2 row-span-2 min-h-72',
}

/** Hold this long without moving to enter edit mode (PRD M02: long press or "Düzenle") */
const HOLD_MS = 550
const HOLD_SLOP = 8

function useLongPress(onLongPress: () => void) {
  const press = useRef<{ x: number; y: number; at: number } | null>(null)
  const swallowClick = useRef(false)
  return {
    onPointerDown: (e: PointerEvent) => {
      press.current = { x: e.clientX, y: e.clientY, at: e.timeStamp }
    },
    onPointerMove: (e: PointerEvent) => {
      const p = press.current
      if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > HOLD_SLOP) press.current = null
    },
    onPointerUp: (e: PointerEvent) => {
      const p = press.current
      press.current = null
      if (!p || e.timeStamp - p.at < HOLD_MS) return
      // The tap that ends a long press must not also press the button under the finger
      swallowClick.current = true
      setTimeout(() => {
        swallowClick.current = false
        onLongPress()
      }, 0)
    },
    onPointerCancel: () => {
      press.current = null
    },
    onClickCapture: (e: { preventDefault: () => void; stopPropagation: () => void }) => {
      if (!swallowClick.current) return
      e.preventDefault()
      e.stopPropagation()
    },
  }
}

/** Two-column widget grid: S = 1×1, M = 2×1, L = 2×2 (PRD M02), with an edit mode for order, size, add and remove. */
export function WidgetGrid({ dayKey, widgets }: { dayKey: DayKey; widgets: Widgets }) {
  const { t } = useTranslation()
  const [editing, setEditing] = useState(false)
  const longPress = useLongPress(() => setEditing(true))
  const { visible, components } = widgets
  if (!editing && visible.length === 0 && widgets.available.length === 0) return null

  return (
    <section aria-labelledby="cards" className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <SectionTitle id="cards">{t('today.cardsTitle')}</SectionTitle>
        <button type="button" onClick={() => setEditing(!editing)} className="min-h-11 rounded-full px-3 text-subhead font-semibold text-accent">
          {editing ? t('today.done') : t('today.edit')}
        </button>
      </div>
      {editing ? (
        <Suspense fallback={null}>
          <WidgetEditor widgets={widgets} />
        </Suspense>
      ) : visible.length === 0 ? (
        <p className="rounded-md bg-surface px-4 py-4 text-callout text-ink-2">{t('today.noCardsEdit')}</p>
      ) : (
        <ul {...longPress} className="grid select-none grid-flow-row-dense grid-cols-2 gap-3 [-webkit-touch-callout:none]">
          {visible.map((slot) => {
            const Widget = components.get(slot.widgetType)
            if (!Widget) return null
            return (
              <li key={slot.instanceId} className={cx('flex', SIZE_CLASS[slot.size])}>
                <ErrorBoundary
                  context={`widget:${slot.widgetType}`}
                  fallback={<p className="flex flex-1 items-center rounded-lg bg-surface-2 p-4 text-footnote text-ink-2">{t('today.cardFailed')}</p>}
                >
                  <Suspense fallback={<div className="flex-1 animate-skeleton rounded-lg bg-surface-2" />}>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <Widget size={slot.size} dayKey={dayKey} />
                    </div>
                  </Suspense>
                </ErrorBoundary>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
