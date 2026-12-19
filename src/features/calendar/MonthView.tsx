import { Check } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { LOCALE } from '../../core/i18n/i18n'
import { useModuleLights } from '../../core/modules/lights'
import { getModule } from '../../core/modules/registry'
import type { ModuleId } from '../../core/modules/types'
import { addDays, dayKeyToDate, startOfWeek, type DayKey } from '../../core/time'
import { Bloom } from '../../design/components/Bloom'
import { cx } from '../../design/cx'
import { FAMILY } from '../../design/family'
import { ICON_SIZE } from '../../design/icon'
import { MarkedDay } from '../../design/components/MarkedDay'
import { useCalendarDots, useDayMarks } from './data'

const dayTitle = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'long', weekday: 'long' })
const MAX_DOTS = 3

/** 6 × 7 grid of day keys starting on the week's first day. */
function monthGrid(first: DayKey, weekStartsOn: 0 | 1): DayKey[] {
  const start = startOfWeek(first, weekStartsOn)
  return Array.from({ length: 42 }, (_, i) => addDays(start, i))
}

/** Layer switches of the month view: one chip per module that has days to show. */
export function LayerChips({ hidden, onToggle }: { hidden: ReadonlySet<ModuleId>; onToggle: (id: ModuleId) => void }) {
  const { t } = useTranslation()
  const { lights } = useModuleLights()
  const ids = [...lights.entries()].filter(([, l]) => l.calendarDays || l.dayMarks).map(([id]) => id)
  if (!ids.length) return null
  return (
    <div role="group" aria-label={t('calendar.layers')} className="flex flex-wrap gap-2">
      {ids.map((id) => {
        const on = !hidden.has(id)
        const f = getModule(id).family
        const fam = FAMILY[f === 'neutral' ? 'rose' : f]
        return (
          <button
            key={id}
            type="button"
            aria-pressed={on}
            aria-label={t('calendar.layerToggle', { name: t(`modules.names.${id}`) })}
            onClick={() => onToggle(id)}
            className={cx(
              'flex h-9 items-center gap-1.5 rounded-full px-3 text-footnote font-semibold transition-colors duration-base',
              on ? cx(fam.fillBg, fam.inkText) : 'bg-surface text-ink-3',
            )}
          >
            <span aria-hidden className={cx('size-2.5 rounded-full', on ? fam.inkBg : 'border-2 border-ink-3')} />
            {t(`modules.names.${id}`)}
            {on && <Check aria-hidden size={ICON_SIZE.s} strokeWidth={2.5} />}
          </button>
        )
      })}
    </div>
  )
}

/**
 * Month view (PRD M19, DESIGN_SYSTEM §7 "Takvim"): today ringed, the selected day a flower, up to three module dots per
 * day (layers can be switched off) plus "+" for more.
 */
export function MonthView({
  month,
  selected,
  today,
  weekStartsOn,
  hidden,
  onSelect,
}: {
  month: DayKey
  selected: DayKey
  today: DayKey
  weekStartsOn: 0 | 1
  hidden: ReadonlySet<ModuleId>
  onSelect: (day: DayKey) => void
}) {
  const { t } = useTranslation()
  const names = t('calendar.weekdaysShort', { returnObjects: true }) as unknown as string[]
  const weekdays = weekStartsOn === 1 ? names : [names[6] ?? '', ...names.slice(0, 6)]
  const all = monthGrid(month, weekStartsOn)
  const inMonth = (k: DayKey) => k.slice(0, 7) === month.slice(0, 7)
  const days = all.slice(35).some(inMonth) ? all : all.slice(0, 35)
  const dots = useCalendarDots(days[0] ?? month, days.at(-1) ?? month, hidden)
  const marks = useDayMarks(days[0] ?? month, days.at(-1) ?? month, hidden)

  return (
    <div role="grid" aria-label={month} className="rounded-lg bg-surface px-2 pt-2 pb-3">
      <div role="row" className="grid grid-cols-7">
        {weekdays.map((w, i) => {
          const weekend = weekStartsOn === 1 ? i >= 5 : i === 0 || i === 6
          return (
            <span
              key={w}
              role="columnheader"
              className={cx('py-1.5 text-center text-caption font-semibold', weekend ? 'text-accent' : 'text-ink-3')}
            >
              {w}
            </span>
          )
        })}
      </div>
      {Array.from({ length: days.length / 7 }, (_, row) => (
        <div key={row} role="row" className="grid grid-cols-7">
          {days.slice(row * 7, row * 7 + 7).map((k) => {
            const isToday = k === today
            const isSelected = k === selected
            const outside = !inMonth(k)
            const mods = dots?.get(k) ?? []
            const mark = marks?.get(k)
            const label = [
              dayTitle.format(dayKeyToDate(k)),
              mark?.label ?? '',
              mods.length ? t('calendar.dots', { count: mods.length }) : '',
            ]
              .filter(Boolean)
              .join(', ')
            return (
              <div key={k} role="gridcell" aria-selected={isSelected} className="flex flex-col items-center py-0.5">
                <button
                  type="button"
                  onClick={() => onSelect(k)}
                  aria-label={label}
                  aria-current={isToday ? 'date' : undefined}
                  className={cx(
                    'relative flex size-11 items-center justify-center rounded-full font-rounded text-body tabular transition-colors duration-fast',
                    isSelected
                      ? 'font-semibold text-on-accent'
                      : isToday
                        ? 'font-semibold text-accent ring-2 ring-accent ring-inset'
                        : outside
                          ? 'text-ink-3 opacity-60'
                          : 'text-ink active:bg-surface-2',
                  )}
                >
                  {isSelected ? (
                    <Bloom className="size-11" fillClass="fill-accent">
                      {Number(k.slice(8))}
                    </Bloom>
                  ) : mark ? (
                    // The cycle layer (DESIGN_SYSTEM §2.6): logged filled, estimates dashed, dotted or hatched
                    <MarkedDay mark={mark}>{Number(k.slice(8))}</MarkedDay>
                  ) : (
                    Number(k.slice(8))
                  )}
                </button>
                <span aria-hidden className="flex h-2 items-center gap-0.5">
                  {mods.slice(0, MAX_DOTS).map((id) => {
                    const f = getModule(id).family
                    return <span key={id} className={cx('size-1.5 rounded-full', FAMILY[f === 'neutral' ? 'rose' : f].inkBg)} />
                  })}
                  {mods.length > MAX_DOTS && <span className="text-caption leading-none text-ink-3">+</span>}
                </span>
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}
