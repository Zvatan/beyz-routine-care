import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatTime, formatWeekday, weekdayOptions } from '../../core/i18n/format'
import { openModuleSheet, useModuleLights } from '../../core/modules/lights'
import { getModule } from '../../core/modules/registry'
import type { AgendaItem } from '../../core/modules/types'
import { addDays, dayKeyToDate, isDayKey, type DayKey } from '../../core/time'
import { toast } from '../../design/components/toast'
import { cx } from '../../design/cx'
import { FAMILY } from '../../design/family'
import { itemsOfDay } from './planner'
import { usePressDrag } from './usePressDrag'

const familyOf = (item: AgendaItem) => {
  const f = item.family ?? getModule(item.moduleId).family
  return f === 'neutral' ? 'rose' : f
}

function Item({ item, movable, onMove }: { item: AgendaItem; movable: boolean; onMove: (item: AgendaItem, day: DayKey) => void }) {
  const [ghost, setGhost] = useState<{ x: number; y: number } | null>(null)
  const fam = FAMILY[familyOf(item)]
  const drag = usePressDrag({
    enabled: movable,
    onStart: (p) => setGhost({ x: p.clientX, y: p.clientY }),
    onMove: (p) => setGhost({ x: p.clientX, y: p.clientY }),
    onEnd: (p) => {
      setGhost(null)
      const lane = document.elementFromPoint(p.clientX, p.clientY)?.closest<HTMLElement>('[data-lane]')?.dataset.lane
      if (isDayKey(lane) && lane !== item.dayKey) onMove(item, lane)
    },
    onCancel: () => setGhost(null),
  })
  const label = (
    <>
      {item.start !== undefined && (
        <span className="shrink-0 font-rounded text-caption font-semibold tabular text-ink-2">{formatTime(item.start)}</span>
      )}
      <span className={cx('truncate text-subhead text-ink', item.done && 'line-through')}>{item.title}</span>
    </>
  )
  return (
    <li>
      <button
        type="button"
        {...drag.handlers}
        onClick={() => {
          if (!drag.isDragging() && item.edit) openModuleSheet(item.moduleId, item.edit.sheet, item.edit.props)
        }}
        aria-describedby={movable ? 'week-drag-hint' : undefined}
        className={cx(
          'flex min-h-10 w-full items-center gap-2 rounded-sm px-3 py-1.5 text-start select-none',
          fam.fillBg,
          movable && 'touch-pan-y',
          (item.done || ghost) && 'opacity-50',
        )}
      >
        {label}
      </button>
      {ghost && (
        <span
          aria-hidden
          className={cx(
            'pointer-events-none fixed z-50 flex h-10 max-w-64 -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-sm px-3 shadow-bar',
            fam.fillBg,
          )}
          style={{ left: ghost.x, top: ghost.y }}
        >
          {label}
        </span>
      )}
    </li>
  )
}

/**
 * Week view (PRD M03 + M19): seven day lanes, Monday first. On a phone the lanes stack instead of squeezing seven
 * columns; with the planner on, tasks are held and dragged to another day.
 */
export function WeekView({
  weekStart,
  today,
  items,
  plannerOn,
  onOpenDay,
}: {
  weekStart: DayKey
  today: DayKey
  items: readonly AgendaItem[]
  plannerOn: boolean
  onOpenDay: (day: DayKey) => void
}) {
  const { t } = useTranslation()
  const { lights } = useModuleLights()

  async function move(item: AgendaItem, day: DayKey) {
    const id = typeof item.edit?.props.id === 'string' ? item.edit.props.id : null
    const action = lights.get('tasks')?.actions?.moveToDay
    if (!id || !action) return
    await action.run({ id, dayKey: day })
    toast(t('calendar.moved', { day: formatWeekday(dayKeyToDate(day)) }))
  }

  return (
    <div className="flex flex-col gap-2.5">
      <p id="week-drag-hint" className="px-1 text-footnote text-ink-3">
        {plannerOn ? t('calendar.dragHint') : t('calendar.plannerOff')}
      </p>
      {Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)).map((day) => {
        const list = itemsOfDay(items, day)
        const date = dayKeyToDate(day)
        const isToday = day === today
        return (
          <section
            key={day}
            data-lane={day}
            aria-label={formatWeekday(date)}
            className={cx('flex gap-3 rounded-lg bg-surface p-3', isToday && 'ring-2 ring-accent ring-inset')}
          >
            <button
              type="button"
              onClick={() => onOpenDay(day)}
              className="flex w-12 shrink-0 flex-col items-center gap-0.5 pt-1"
              aria-label={`${t('calendar.openDay')}: ${formatWeekday(date)} ${date.getDate()}`}
            >
              <span className={cx('text-caption font-semibold', isToday ? 'text-accent' : 'text-ink-3')}>
                {weekdayOptions().find((o) => o.value === date.getDay())?.label}
              </span>
              <span className={cx('font-display text-title-2 tabular', isToday ? 'text-accent' : 'text-ink')}>{date.getDate()}</span>
            </button>
            {list.length ? (
              <ul className="flex min-w-0 flex-1 flex-col gap-1.5">
                {list.map((item) => (
                  <Item
                    key={item.id}
                    item={item}
                    movable={plannerOn && !!item.movable && !item.done}
                    onMove={(it, d) => void move(it, d)}
                  />
                ))}
              </ul>
            ) : (
              <p className="flex flex-1 items-center text-footnote text-ink-3">{t('calendar.weekLaneEmpty')}</p>
            )}
          </section>
        )
      })}
    </div>
  )
}
