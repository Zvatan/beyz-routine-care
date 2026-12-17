import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LOCALE } from '../../core/i18n/i18n'
import { addDays, dayKeyToDate, parseDayKey, startOfWeek, toDayKey, type DayKey } from '../../core/time'
import { IconButton } from '../../design/components/Button'
import { Page } from '../../design/components/Page'
import { cx } from '../../design/cx'
import { ICON_SIZE, ICON_STROKE } from '../../design/icon'

const monthTitle = new Intl.DateTimeFormat(LOCALE, { month: 'long', year: 'numeric' })
const dayTitle = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'long', weekday: 'long' })
const pad = (n: number) => String(n).padStart(2, '0')

/** First day of the month containing `key`. */
const monthStart = (key: DayKey) => parseDayKey(`${key.slice(0, 7)}-01`)

function shiftMonth(first: DayKey, delta: number): DayKey {
  const d = dayKeyToDate(first)
  const m = new Date(d.getFullYear(), d.getMonth() + delta, 1)
  return parseDayKey(`${m.getFullYear()}-${pad(m.getMonth() + 1)}-01`)
}

/** 6 × 7 grid of day keys, Monday first (ARCHITECTURE §9). */
function monthGrid(first: DayKey): DayKey[] {
  const start = startOfWeek(first, 1)
  return Array.from({ length: 42 }, (_, i) => addDays(start, i))
}

export function CalendarScreen() {
  const { t } = useTranslation()
  // Calendar dates use the midnight boundary; the 04:00 day start applies to entries, not to the grid.
  const [today] = useState(() => toDayKey(Date.now(), 0))
  const [month, setMonth] = useState(() => monthStart(today))
  const [selected, setSelected] = useState<DayKey>(today)
  const weekdays = t('calendar.weekdaysShort', { returnObjects: true }) as string[]
  const days = useMemo(() => monthGrid(month), [month])
  const inMonth = (k: DayKey) => k.slice(0, 7) === month.slice(0, 7)
  // Drop a trailing week that belongs entirely to the next month
  const visible = days.slice(35).some(inMonth) ? days : days.slice(0, 35)

  return (
    <Page
      title={t('calendar.title')}
      actions={
        month !== monthStart(today) || selected !== today ? (
          <button
            type="button"
            onClick={() => {
              setMonth(monthStart(today))
              setSelected(today)
            }}
            className="h-11 px-3 text-body text-lavender-ink transition-opacity duration-fast active:opacity-60"
          >
            {t('calendar.today')}
          </button>
        ) : undefined
      }
    >
      <section className="rounded-lg bg-surface px-2 pt-2 pb-3">
        <div className="flex items-center justify-between ps-3">
          <h2 className="text-title-3 text-ink first-letter:uppercase" aria-live="polite">
            {monthTitle.format(dayKeyToDate(month))}
          </h2>
          <div className="flex">
            <IconButton icon={ChevronLeft} label={t('calendar.prevMonth')} onClick={() => setMonth(shiftMonth(month, -1))} />
            <IconButton icon={ChevronRight} label={t('calendar.nextMonth')} onClick={() => setMonth(shiftMonth(month, 1))} />
          </div>
        </div>

        <div role="grid" aria-label={monthTitle.format(dayKeyToDate(month))} className="mt-1">
          <div role="row" className="grid grid-cols-7">
            {weekdays.map((w) => (
              <span key={w} role="columnheader" className="py-1.5 text-center text-caption font-semibold text-ink-3">
                {w}
              </span>
            ))}
          </div>
          {Array.from({ length: visible.length / 7 }, (_, row) => (
            <div key={row} role="row" className="grid grid-cols-7">
              {visible.slice(row * 7, row * 7 + 7).map((k) => {
                const isToday = k === today
                const isSelected = k === selected
                const outside = !inMonth(k)
                return (
                  <div key={k} role="gridcell" aria-selected={isSelected} className="flex justify-center py-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSelected(k)
                        if (outside) setMonth(monthStart(k))
                      }}
                      aria-label={dayTitle.format(dayKeyToDate(k))}
                      aria-current={isToday ? 'date' : undefined}
                      className={cx(
                        'flex size-11 items-center justify-center rounded-full font-rounded text-body tabular transition-colors duration-fast',
                        isSelected ? 'bg-ink font-semibold text-bg' : isToday ? 'font-semibold text-ink ring-2 ring-ink ring-inset' : '',
                        !isSelected && !isToday && (outside ? 'text-ink-3 opacity-60' : 'text-ink active:bg-surface-2'),
                      )}
                    >
                      {Number(k.slice(8))}
                    </button>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </section>

      <section aria-live="polite" className="flex flex-col gap-1.5">
        <h2 className="px-4 text-footnote text-ink-3 first-letter:uppercase">{dayTitle.format(dayKeyToDate(selected))}</h2>
        <div className="flex items-start gap-3 rounded-md bg-surface px-4 py-3.5">
          <CalendarDays aria-hidden size={ICON_SIZE.m} strokeWidth={ICON_STROKE} className="mt-0.5 shrink-0 text-ink-3" />
          <div className="flex flex-col">
            <p className="text-body text-ink">{t('calendar.dayEmpty')}</p>
            <p className="text-footnote text-ink-3">{t('calendar.dayEmptyHint')}</p>
          </div>
        </div>
      </section>
    </Page>
  )
}
