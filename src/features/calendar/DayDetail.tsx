import { CalendarClock, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { formatDayLong, formatTime } from '../../core/i18n/format'
import { openModuleSheet, useModuleLights } from '../../core/modules/lights'
import { getModule } from '../../core/modules/registry'
import type { AgendaItem, ModuleId } from '../../core/modules/types'
import { dayKeyToDate, type DayKey } from '../../core/time'
import { Button } from '../../design/components/Button'
import { SectionTitle } from '../../design/components/SectionTitle'
import { cx } from '../../design/cx'
import { FAMILY } from '../../design/family'
import { ICON_SIZE, ICON_STROKE } from '../../design/icon'
import { MODULE_ICONS } from '../../design/moduleIcons'
import { Timeline } from '../today/Timeline'
import { useTimeline } from '../today/useDayLayers'
import { itemsOfDay } from './planner'

/** Sheets that can start on another day (`props.at`): a past day gets records, any day gets tasks (PRD M19). */
const ADDERS: readonly { moduleId: ModuleId; sheet: string; logs: boolean }[] = [
  { moduleId: 'water', sheet: 'add', logs: true },
  { moduleId: 'caffeine', sheet: 'log', logs: true },
  { moduleId: 'mood', sheet: 'entry', logs: true },
  { moduleId: 'sleep', sheet: 'entry', logs: true },
  { moduleId: 'tasks', sheet: 'edit', logs: false },
]

/** The same clock time on another calendar day, never in the future. */
function momentOn(day: DayKey, now: number): number {
  const d = dayKeyToDate(day)
  const n = new Date(now)
  return Math.min(now, new Date(d.getFullYear(), d.getMonth(), d.getDate(), n.getHours(), n.getMinutes()).getTime())
}

/**
 * Gün ayrıntısı (PRD M19): the plan of the day (routines, tasks), its records (the timeline, editable and deletable),
 * and adding records to a past day — a water log added here counts towards that day's total and charts (acceptance).
 */
export function DayDetail({
  day,
  today,
  now,
  agenda,
  onOpenDay,
}: {
  day: DayKey
  today: DayKey
  now: number
  agenda: readonly AgendaItem[]
  onOpenDay: () => void
}) {
  const { t } = useTranslation()
  const { enabled } = useModuleLights()
  const records = useTimeline(day, now)
  const plan = itemsOfDay(agenda, day)
  const future = day > today
  const adders = ADDERS.filter((a) => enabled.has(a.moduleId) && (!a.logs || !future))

  return (
    <section aria-labelledby="day-detail" className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <SectionTitle id="day-detail">{formatDayLong(dayKeyToDate(day))}</SectionTitle>
        <Button variant="text" size="regular" icon={CalendarClock} onClick={onOpenDay}>
          {t('calendar.openDay')}
        </Button>
      </div>

      {plan.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="px-1 text-headline text-ink">{t('calendar.plan')}</h3>
          <ul className="flex flex-col gap-1.5">
            {plan.map((item) => {
              const f = item.family ?? getModule(item.moduleId).family
              const fam = FAMILY[f === 'neutral' ? 'rose' : f]
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => item.edit && openModuleSheet(item.moduleId, item.edit.sheet, item.edit.props)}
                    className={cx('flex min-h-12 w-full items-center gap-3 rounded-md px-4 py-2 text-start', fam.fillBg)}
                  >
                    <span className="w-12 shrink-0 font-rounded text-subhead font-semibold tabular text-ink-2">
                      {item.start !== undefined ? formatTime(item.start) : '–'}
                    </span>
                    <span className={cx('flex-1 text-body text-ink', item.done && 'line-through')}>{item.title}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <h3 className="px-1 text-headline text-ink">{t('calendar.records')}</h3>
        {records && records.length > 0 ? (
          <Timeline items={records} />
        ) : (
          <p className="rounded-md bg-surface px-4 py-3 text-callout text-ink-2">
            {plan.length ? t('calendar.dayEmpty') : t('calendar.noPlan')}
          </p>
        )}
      </div>

      {adders.length > 0 && (
        <div className="flex flex-col gap-2">
          <h3 className="px-1 text-headline text-ink">{t('calendar.addToDay')}</h3>
          <div className="flex flex-wrap gap-2">
            {adders.map((a) => {
              const mod = getModule(a.moduleId)
              const Icon = MODULE_ICONS[mod.icon]
              const fam = FAMILY[mod.family === 'neutral' ? 'rose' : mod.family]
              return (
                <button
                  key={a.moduleId}
                  type="button"
                  onClick={() => openModuleSheet(a.moduleId, a.sheet, a.logs ? { at: momentOn(day, now) } : { dueDayKey: day })}
                  className={cx('flex h-11 items-center gap-2 rounded-full ps-3 pe-4 text-subhead font-semibold', fam.fillBg, fam.inkText)}
                >
                  <Icon aria-hidden size={ICON_SIZE.s} strokeWidth={ICON_STROKE} />
                  {t(`modules.names.${a.moduleId}`)}
                  <Plus aria-hidden size={ICON_SIZE.s} strokeWidth={2.5} />
                </button>
              )
            })}
          </div>
        </div>
      )}
    </section>
  )
}
