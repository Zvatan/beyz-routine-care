import { ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router'
import { useClock, useSettings } from '../../core/hooks/useToday'
import { formatDayLong, formatDayMonth } from '../../core/i18n/format'
import { LOCALE } from '../../core/i18n/i18n'
import { useModuleLights } from '../../core/modules/lights'
import { addDays, dayKeyToDate, isDayKey, parseDayKey, startOfWeek, toDayKey, type DayKey } from '../../core/time'
import { GARDENS } from '../../design/components/gardens'
import { Page } from '../../design/components/Page'
import { SegmentedControl } from '../../design/components/SegmentedControl'
import { useAgenda, useHiddenLayers } from './data'
import { DayDetail } from './DayDetail'
import { DayView } from './DayView'
import { LayerChips, MonthView } from './MonthView'
import { WeekView } from './WeekView'

type View = 'month' | 'week' | 'day'
const VIEWS: View[] = ['month', 'week', 'day']
const monthTitle = new Intl.DateTimeFormat(LOCALE, { month: 'long', year: 'numeric' })
const pad = (n: number) => String(n).padStart(2, '0')

const monthStart = (key: DayKey) => parseDayKey(`${key.slice(0, 7)}-01`)
function shiftMonth(day: DayKey, delta: number): DayKey {
  const d = dayKeyToDate(day)
  const target = new Date(d.getFullYear(), d.getMonth() + delta, 1)
  // Keep the day of month when it exists (31 March → 30 April)
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()
  return parseDayKey(`${target.getFullYear()}-${pad(target.getMonth() + 1)}-${pad(Math.min(d.getDate(), last))}`)
}

/** Round accent-fill button: 40 px visual, 44 px hit area. */
function NavButton({ icon: Icon, label, onClick }: { icon: LucideIcon; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="relative flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-fill text-accent transition-transform duration-base ease-spring before:absolute before:-inset-0.5 active:scale-92"
    >
      <Icon aria-hidden size={20} strokeWidth={2.25} />
    </button>
  )
}

/**
 * Takvim (PRD M19, with the M03 planner): month with module layers and the day detail, a week of day lanes and a day
 * grid. `#/calendar?view=month|week|day&date=YYYY-MM-DD` (ARCHITECTURE §6). Calendar days start at midnight; entries keep
 * their own day (04:00 start).
 */
export function CalendarScreen() {
  const { t } = useTranslation()
  const now = useClock()
  const { weekStartsOn } = useSettings()
  const { enabled } = useModuleLights()
  const [params, setParams] = useSearchParams()
  const [hidden, toggleLayer] = useHiddenLayers()
  const today = toDayKey(now, 0)
  const viewParam = params.get('view')
  const view: View = viewParam === 'week' || viewParam === 'day' ? viewParam : 'month'
  const dateParam = params.get('date')
  const date = isDayKey(dateParam) ? dateParam : today
  const weekStart = startOfWeek(date, weekStartsOn)
  const plannerOn = enabled.has('planner')
  const range = view === 'week' ? [addDays(weekStart, -1), addDays(weekStart, 7)] : [addDays(date, -1), addDays(date, 1)]
  const agenda = useAgenda(range[0] ?? date, range[1] ?? date)

  const go = (next: { view?: View; date?: DayKey }) => setParams({ view: next.view ?? view, date: next.date ?? date }, { replace: true })

  const title =
    view === 'month'
      ? monthTitle.format(dayKeyToDate(monthStart(date)))
      : view === 'week'
        ? t('calendar.weekRange', {
            from: formatDayMonth(dayKeyToDate(weekStart)),
            to: formatDayMonth(dayKeyToDate(addDays(weekStart, 6))),
          })
        : formatDayLong(dayKeyToDate(date))
  const step = (dir: 1 | -1) => go({ date: view === 'month' ? shiftMonth(date, dir) : addDays(date, view === 'week' ? 7 * dir : dir) })
  const prevLabel = view === 'month' ? t('calendar.prevMonth') : view === 'week' ? t('calendar.prevWeek') : t('calendar.prevDay')
  const nextLabel = view === 'month' ? t('calendar.nextMonth') : view === 'week' ? t('calendar.nextWeek') : t('calendar.nextDay')

  return (
    <Page
      title={t('calendar.title')}
      garden={GARDENS.calendar}
      actions={
        date !== today ? (
          <button
            type="button"
            onClick={() => go({ date: today })}
            className="h-11 px-3 text-body font-semibold text-accent transition-opacity duration-fast active:opacity-60"
          >
            {t('calendar.today')}
          </button>
        ) : undefined
      }
    >
      <SegmentedControl
        label={t('calendar.title')}
        value={view}
        onChange={(v) => go({ view: v })}
        options={VIEWS.map((v) => ({ value: v, label: t(`calendar.views.${v}`) }))}
      />

      <div className="flex items-center justify-between gap-3">
        <h2 className="font-display text-title-2 text-ink first-letter:uppercase" aria-live="polite">
          {title}
        </h2>
        <div className="flex gap-2">
          <NavButton icon={ChevronLeft} label={prevLabel} onClick={() => step(-1)} />
          <NavButton icon={ChevronRight} label={nextLabel} onClick={() => step(1)} />
        </div>
      </div>

      {view === 'month' && (
        <>
          <LayerChips hidden={hidden} onToggle={toggleLayer} />
          <MonthView
            month={monthStart(date)}
            selected={date}
            today={today}
            weekStartsOn={weekStartsOn}
            hidden={hidden}
            onSelect={(d) => go({ date: d })}
          />
          <DayDetail day={date} today={today} now={now} agenda={agenda ?? []} onOpenDay={() => go({ view: 'day' })} />
        </>
      )}
      {view === 'week' && (
        <WeekView
          weekStart={weekStart}
          today={today}
          items={agenda ?? []}
          plannerOn={plannerOn}
          onOpenDay={(d) => go({ view: 'day', date: d })}
        />
      )}
      {view === 'day' && <DayView date={date} items={agenda ?? []} plannerOn={plannerOn} now={now} />}
    </Page>
  )
}
