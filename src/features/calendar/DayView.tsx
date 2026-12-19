import { useLiveQuery } from 'dexie-react-hooks'
import { GripHorizontal } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { useTranslation } from 'react-i18next'
import { db } from '../../core/db/db'
import { formatTime } from '../../core/i18n/format'
import { openModuleSheet, useModuleLights } from '../../core/modules/lights'
import { getModule } from '../../core/modules/registry'
import type { AgendaItem } from '../../core/modules/types'
import { dayKeyToDate, formatClock, parseClock, weekday, type DayKey } from '../../core/time'
import { toast } from '../../design/components/toast'
import { cx } from '../../design/cx'
import { FAMILY } from '../../design/family'
import { ICON_SIZE, ICON_STROKE } from '../../design/icon'
import { calendarDaySpan, dailyBands, dropBlock, placeBlocks, resizeBlock, type Placed, type Span } from './planner'
import { usePressDrag } from './usePressDrag'

/** One minute = one CSS pixel: the day is 1440 px tall and the maths stays readable. */
const GUTTER = 'calc(var(--spacing) * 12)'
const MIN = 60_000

type Timed = AgendaItem & Span

const familyOf = (item: AgendaItem) => {
  const f = item.family ?? getModule(item.moduleId).family
  return f === 'neutral' ? 'rose' : f
}
const taskIdOf = (item: AgendaItem) => (typeof item.edit?.props.id === 'string' ? item.edit.props.id : null)
const openItem = (item: AgendaItem) => item.edit && openModuleSheet(item.moduleId, item.edit.sheet, item.edit.props)

function useSchedule() {
  const { t } = useTranslation()
  const { lights } = useModuleLights()
  return async (item: AgendaItem, span: Span) => {
    const id = taskIdOf(item)
    const action = lights.get('tasks')?.actions?.schedule
    if (!id || !action) return
    await action.run({ id, start: span.start, end: span.end })
    toast(t('calendar.scheduled', { time: formatTime(span.start) }))
  }
}

function Block({
  placed,
  grid,
  movable,
  now,
  onDrop,
}: {
  placed: Placed<Timed>
  grid: Span
  movable: boolean
  now: number
  onDrop: (item: AgendaItem, span: Span) => void
}) {
  const { item, startMin, endMin, column, columns, cutStart, cutEnd } = placed
  const [delta, setDelta] = useState<{ mode: 'move' | 'resize'; min: number } | null>(null)
  const step = (dy: number) => Math.round(dy / 15) * 15
  const move = usePressDrag({
    enabled: movable,
    onStart: () => setDelta({ mode: 'move', min: 0 }),
    onMove: (p) => setDelta({ mode: 'move', min: step(p.dy) }),
    onEnd: (p) => {
      setDelta(null)
      const span = dropBlock(grid, startMin + step(p.dy), endMin - startMin)
      if (span.start !== item.start) onDrop(item, span)
    },
    onCancel: () => setDelta(null),
  })
  const resize = usePressDrag({
    enabled: movable,
    onStart: () => setDelta({ mode: 'resize', min: 0 }),
    onMove: (p) => setDelta({ mode: 'resize', min: step(p.dy) }),
    onEnd: (p) => {
      setDelta(null)
      const span = resizeBlock(item, grid, endMin + step(p.dy))
      if (span.end !== item.end) onDrop(item, span)
    },
    onCancel: () => setDelta(null),
  })
  const top = startMin + (delta?.mode === 'move' ? delta.min : 0)
  const height = Math.max(15, endMin - startMin + (delta?.mode === 'resize' ? delta.min : 0))
  const fam = FAMILY[familyOf(item)]
  const past = item.end < now
  const sleep = item.kind === 'sleep'
  const width = `calc((100% - ${GUTTER} - var(--spacing) * 2) / ${columns})`

  return (
    <div className={cx('absolute', delta && 'z-20')} style={{ top, height, left: `calc(${GUTTER} + ${width} * ${column})`, width }}>
      <button
        type="button"
        {...move.handlers}
        // The family ink as the block's edge colour (a token, not a raw value)
        style={{ borderInlineStartColor: `var(--c-${sleep ? 'lavender' : familyOf(item)}-ink)` }}
        onClick={() => {
          if (!move.isDragging()) openItem(item)
        }}
        aria-label={`${item.title}, ${formatTime(item.start)} – ${formatTime(item.end)}`}
        aria-describedby={movable ? 'planner-drag-hint' : undefined}
        className={cx(
          'flex size-full flex-col overflow-hidden border-s-4 px-2 py-1 text-start transition-[transform,box-shadow] duration-fast',
          sleep ? 'bg-lavender-fill/70' : fam.fillBg,
          cutStart ? 'rounded-t-none' : 'rounded-t-sm',
          cutEnd ? 'rounded-b-none' : 'rounded-b-sm',
          (item.done || past) && !delta && 'opacity-60',
          delta && 'scale-103 shadow-bar',
          movable && 'touch-pan-y select-none',
        )}
      >
        <span className={cx('truncate text-footnote font-semibold text-ink', item.done && 'line-through')}>{item.title}</span>
        {height >= 36 && (
          <span className="truncate text-caption text-ink-2 tabular">
            {formatClock(top)} – {formatClock(top + height)}
          </span>
        )}
      </button>
      {movable && (
        <span
          {...resize.handlers}
          aria-hidden
          className="absolute inset-x-0 bottom-0 flex h-3.5 touch-pan-y cursor-ns-resize items-center justify-center select-none"
        >
          <GripHorizontal aria-hidden size={ICON_SIZE.s} strokeWidth={ICON_STROKE} className="text-ink-3" />
        </span>
      )}
    </div>
  )
}

/** A tray chip: tap opens the task, hold-and-drag drops it on an hour of the grid (time-blocking). */
function TrayChip({
  item,
  gridRef,
  grid,
  onDrop,
}: {
  item: AgendaItem
  gridRef: RefObject<HTMLDivElement | null>
  grid: Span
  onDrop: (item: AgendaItem, span: Span) => void
}) {
  const [ghost, setGhost] = useState<{ x: number; y: number } | null>(null)
  const fam = FAMILY[familyOf(item)]
  const drag = usePressDrag({
    onStart: (p) => setGhost({ x: p.clientX, y: p.clientY }),
    onMove: (p) => setGhost({ x: p.clientX, y: p.clientY }),
    onEnd: (p) => {
      setGhost(null)
      const rect = gridRef.current?.getBoundingClientRect()
      if (!rect || p.clientY < rect.top || p.clientY > rect.bottom) return
      onDrop(item, dropBlock(grid, p.clientY - rect.top - 15, 30))
    },
    onCancel: () => setGhost(null),
  })
  return (
    <>
      <button
        type="button"
        {...drag.handlers}
        onClick={() => {
          if (!drag.isDragging()) openItem(item)
        }}
        aria-describedby="planner-tray-hint"
        className={cx(
          'flex h-10 touch-pan-y items-center rounded-full px-4 text-subhead font-semibold select-none',
          fam.fillBg,
          fam.inkText,
          ghost && 'opacity-40',
        )}
      >
        {item.title}
      </button>
      {ghost && (
        <span
          aria-hidden
          className={cx(
            'pointer-events-none fixed z-50 flex h-10 -translate-x-1/2 -translate-y-1/2 items-center rounded-full px-4 text-subhead font-semibold shadow-bar',
            fam.fillBg,
            fam.inkText,
          )}
          style={{ left: ghost.x, top: ghost.y }}
        >
          {item.title}
        </span>
      )}
    </>
  )
}

/**
 * Day view (PRD M03 + M19): a 24-hour grid of the calendar day with routines, timed tasks and sleep; the usual sleep
 * window and work hours shaded; past hours faded; a now line. With the planner on, tasks are dragged between hours,
 * resized from their bottom edge and dropped in from the tray of tasks without a time.
 */
export function DayView({ date, items, plannerOn, now }: { date: DayKey; items: readonly AgendaItem[]; plannerOn: boolean; now: number }) {
  const { t } = useTranslation()
  const gridRef = useRef<HTMLDivElement>(null)
  const schedule = useSchedule()
  const profile = useLiveQuery(() => db.profile.get('profile'), [])
  const grid = useMemo(() => {
    const d = dayKeyToDate(date)
    return calendarDaySpan(d.getFullYear(), d.getMonth(), d.getDate())
  }, [date])
  const timed = items.filter((i): i is Timed => i.start !== undefined && i.end !== undefined)
  const placed = placeBlocks(timed, grid)
  const untimed = items.filter((i) => i.start === undefined && i.dayKey === date && !i.done)
  const isToday = now >= grid.start && now < grid.end
  const nowMin = Math.round((now - grid.start) / MIN)

  const sleep = profile?.usualSleep ? dailyBands(parseClock(profile.usualSleep.bedtime), parseClock(profile.usualSleep.wake)) : []
  const work =
    profile?.work && profile.work !== 'irregular' && profile.work.days.includes(weekday(date))
      ? dailyBands(parseClock(profile.work.start), parseClock(profile.work.end))
      : []

  // Opening a day brings the useful part into sight: an hour before now on today, else 07:00
  useEffect(() => {
    const el = gridRef.current
    if (!el) return
    const n = Date.now()
    const minutes = n >= grid.start && n < grid.end ? Math.max(0, Math.round((n - grid.start) / MIN) - 60) : 7 * 60
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + minutes - 120 })
  }, [grid])

  return (
    <div className="flex flex-col gap-3">
      {untimed.length > 0 && (
        // Sticky under the header, so a task can be dragged straight onto any hour of the scrolled grid
        <section aria-labelledby="planner-tray" className="sticky top-[calc(env(safe-area-inset-top)+var(--spacing)*11)] z-20 flex flex-col gap-2 rounded-lg bg-surface p-3 shadow-bar">
          <h3 id="planner-tray" className="px-1 text-headline text-ink">
            {plannerOn ? t('calendar.tray') : t('calendar.untimed')}
          </h3>
          <div className="flex flex-wrap gap-2">
            {untimed.map((item) =>
              plannerOn && item.movable ? (
                <TrayChip key={item.id} item={item} gridRef={gridRef} grid={grid} onDrop={(i, s) => void schedule(i, s)} />
              ) : (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openItem(item)}
                  className={cx('flex h-10 items-center rounded-full px-4 text-subhead', FAMILY[familyOf(item)].fillBg, 'text-ink')}
                >
                  {item.title}
                </button>
              ),
            )}
          </div>
          <p id="planner-tray-hint" className="px-1 text-footnote text-ink-3">
            {plannerOn ? t('calendar.trayHint') : t('calendar.plannerOff')}
          </p>
        </section>
      )}

      <section aria-label={t('calendar.dayGrid', { day: date })} className="rounded-lg bg-surface py-2 pe-2">
        <p id="planner-drag-hint" className="sr-only">
          {t('calendar.dragHint')}
        </p>
        <div ref={gridRef} className="relative" style={{ height: 24 * 60 }}>
          {sleep.map((b) => (
            <div
              key={`s${b.from}`}
              aria-hidden
              className="absolute end-0 bg-lavender-fill/45"
              style={{ top: b.from, height: b.to - b.from, left: GUTTER }}
            >
              <span className="ms-2 text-caption text-lavender-ink">{t('calendar.sleep')}</span>
            </div>
          ))}
          {work.map((b) => (
            <div
              key={`w${b.from}`}
              aria-hidden
              className="absolute end-0 bg-sky-fill/40"
              style={{ top: b.from, height: b.to - b.from, left: GUTTER }}
            >
              <span className="ms-2 text-caption text-sky-ink">{t('calendar.work')}</span>
            </div>
          ))}
          {Array.from({ length: 24 }, (_, h) => (
            <div
              key={h}
              aria-hidden
              className={cx('absolute inset-x-0 flex items-start', isToday && h * 60 + 60 <= nowMin && 'opacity-55')}
              style={{ top: h * 60, height: 60 }}
            >
              <span className="w-12 shrink-0 -translate-y-2 pe-2 text-end font-rounded text-caption text-ink-3 tabular">
                {h === 0 ? '' : `${String(h).padStart(2, '0')}:00`}
              </span>
              <span className="mt-0 h-px flex-1 bg-hairline" />
            </div>
          ))}
          {placed.map((p) => (
            <Block
              key={p.item.id}
              placed={p}
              grid={grid}
              movable={plannerOn && !!p.item.movable && !p.item.done}
              now={now}
              onDrop={(i, s) => void schedule(i, s)}
            />
          ))}
          {isToday && (
            <div
              aria-hidden
              className="pointer-events-none absolute end-0 z-10 flex items-center"
              style={{ top: nowMin - 4, left: `calc(${GUTTER} - var(--spacing) * 1.5)` }}
            >
              <span className="size-2.5 rounded-full bg-accent" />
              <span className="h-0.5 flex-1 bg-accent" />
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
