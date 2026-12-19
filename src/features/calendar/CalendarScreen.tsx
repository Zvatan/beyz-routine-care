import { CalendarDays, ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LOCALE } from '../../core/i18n/i18n'
import { addDays, dayKeyToDate, parseDayKey, startOfWeek, toDayKey, type DayKey } from '../../core/time'
import { Bloom } from '../../design/components/Bloom'
import { GARDENS } from '../../design/components/gardens'
import { Page } from '../../design/components/Page'
import { SectionTitle } from '../../design/components/SectionTitle'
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

/** Round accent-fill button: 40 px visual, 44 px hit area. */
function MonthButton({ icon: Icon, label, onClick }: { icon: LucideIcon; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="relative flex size-10 items-center justify-center rounded-full bg-accent-fill text-accent transition-transform duration-base ease-spring before:absolute before:-inset-0.5 active:scale-92"
    >
      <Icon aria-hidden size={ICON_SIZE.m} strokeWidth={2.25} />
    </button>
  )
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
      garden={GARDENS.calendar}
      actions={
        month !== monthStart(today) || selected !== today ? (
          <button
            type="button"
            onClick={() => {
              setMonth(monthStart(today))
              setSelected(today)
            }}
            className="h-11 px-3 text-body font-semibold text-accent transition-opacity duration-fast active:opacity-60"
          >
            {t('calendar.today')}
          </button>
        ) : undefined
      }
    >
      <section className="rounded-lg bg-surface px-2 pt-4 pb-3">
        <div className="flex items-center justify-between gap-3 ps-3 pe-1.5">
          <h2 className="font-display text-title-2 text-ink first-letter:uppercase" aria-live="polite">
            {monthTitle.format(dayKeyToDate(month))}
          </h2>
          <div className="flex gap-2">
            <MonthButton icon={ChevronLeft} label={t('calendar.prevMonth')} onClick={() => setMonth(shiftMonth(month, -1))} />
            <MonthButton icon={ChevronRight} label={t('calendar.nextMonth')} onClick={() => setMonth(shiftMonth(month, 1))} />
          </div>
        </div>

        <div role="grid" aria-label={monthTitle.format(dayKeyToDate(month))} className="mt-3">
          <div role="row" className="grid grid-cols-7">
            {weekdays.map((w, i) => (
              <span
                key={w}
                role="columnheader"
                className={cx('py-1.5 text-center text-caption font-semibold', i >= 5 ? 'text-accent' : 'text-ink-3')}
              >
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
                      ) : (
                        Number(k.slice(8))
                      )}
                    </button>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </section>

      <section aria-live="polite" className="flex flex-col gap-2">
        <SectionTitle className="first-letter:uppercase">{dayTitle.format(dayKeyToDate(selected))}</SectionTitle>
        <div className="flex items-start gap-3 rounded-md bg-surface p-4">
          <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full bg-lavender-fill">
            <CalendarDays size={ICON_SIZE.m} strokeWidth={ICON_STROKE} className="text-lavender-ink" />
          </span>
          <div className="flex flex-col gap-0.5">
            <p className="text-headline text-ink">{t('calendar.dayEmpty')}</p>
            <p className="text-subhead text-ink-2">{t('calendar.dayEmptyHint')}</p>
          </div>
        </div>
      </section>
    </Page>
  )
}
