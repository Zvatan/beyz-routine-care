import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Repeat } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import { getDayFlags, setDayFlag, type DayFlag } from '../../../core/dayflags/dayFlags'
import { useToday } from '../../../core/hooks/useToday'
import { openModuleSheet } from '../../../core/modules/lights'
import type { DayKey } from '../../../core/time'
import { Bloom } from '../../../design/components/Bloom'
import { Button, IconButton } from '../../../design/components/Button'
import { EmptyState } from '../../../design/components/EmptyState'
import { Page } from '../../../design/components/Page'
import { toast } from '../../../design/components/toast'
import { cx } from '../../../design/cx'
import { FAMILY } from '../../../design/family'
import { ICON_SIZE, ICON_STROKE } from '../../../design/icon'
import type { DayStatus } from '../domain/habits'
import { NS } from '../i18n'
import { frequencyText } from './format'
import { HabitCheck } from './HabitCheck'
import { HabitIcon } from './HabitIcon'
import { useHabits, type HabitView } from './useHabits'

const CELL: Record<DayStatus, string> = {
  done: '',
  partial: '',
  skipped: 'border-2 border-dashed border-ink-3',
  protected: 'border-2 border-dashed border-ink-3',
  none: 'bg-surface',
  notScheduled: 'bg-surface/50',
}

/** The last 14 days as small cells: filled = done, half = partial, dashed = skipped or protected, empty = not done. */
function HistoryStrip({ view }: { view: HabitView }) {
  const { t } = useTranslation(NS)
  const fam = FAMILY[view.habit.family]
  const done = view.history.filter((h) => h.status === 'done').length
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-caption text-ink-2">{t('history')}</span>
      <div role="img" aria-label={`${t('history')}: ${done}/${view.history.length}`} className="grid grid-cols-14 gap-1">
        {view.history.map((h) => (
          <span
            key={h.dayKey}
            className={cx('h-5 rounded-xs', h.status === 'done' ? fam.inkBg : h.status === 'partial' ? fam.popBg : CELL[h.status])}
          />
        ))}
      </div>
    </div>
  )
}

function HabitCard({ view, dayKey }: { view: HabitView; dayKey: DayKey }) {
  const { t } = useTranslation(NS)
  const { habit } = view
  const fam = FAMILY[habit.family]
  const unit =
    view.streak === 0 ? null : habit.frequency.type === 'timesPerWeek' ? 'week' : habit.frequency.type === 'timesPerMonth' ? 'month' : 'day'
  const periodText =
    habit.frequency.type === 'timesPerWeek'
      ? t('thisWeek', { done: view.period.done, required: view.period.required })
      : habit.frequency.type === 'timesPerMonth'
        ? t('thisMonth', { done: view.period.done, required: view.period.required })
        : habit.kind !== 'boolean' && !view.linked
          ? t('todayValue', {
              value: view.value,
              target: `${view.target}${habit.kind === 'duration' ? ` ${t('units.minutesShort')}` : habit.unit ? ` ${habit.unit}` : ''}`,
            })
          : t(`status.${view.status}`)

  return (
    <article className={cx('flex flex-col gap-4 rounded-lg p-4', fam.fillBg)}>
      <header className="flex items-center gap-3">
        <Bloom className="size-11" fillClass="fill-surface">
          <HabitIcon name={habit.icon} aria-hidden size={ICON_SIZE.m} strokeWidth={ICON_STROKE} className={fam.inkText} />
        </Bloom>
        <button
          type="button"
          onClick={() => openModuleSheet('habits', 'edit', { id: habit.id })}
          className="flex min-w-0 flex-1 flex-col text-start"
        >
          <h2 className="font-display text-title-3 text-ink">{habit.name}</h2>
          <span className="text-footnote text-ink-2">{frequencyText(habit.frequency)}</span>
        </button>
        <HabitCheck view={view} dayKey={dayKey} />
      </header>
      <div className="flex items-end justify-between gap-3">
        <p className="flex flex-col">
          <span className="font-display text-num-display-m text-ink tabular">
            {view.consistency === null ? '–' : t('consistencyValue', { value: Math.round(view.consistency * 100) })}
          </span>
          <span className="text-footnote text-ink-2">{view.consistency === null ? t('consistencyNone') : t('consistency')}</span>
        </p>
        <p className="flex flex-col items-end text-end">
          <span className={cx('text-subhead font-semibold', fam.inkText)}>{periodText}</span>
          {unit && (
            <span className="text-footnote text-ink-2">{t('streak', { value: t(`streakUnit.${unit}`, { count: view.streak }) })}</span>
          )}
        </p>
      </div>
      <HistoryStrip view={view} />
    </article>
  )
}

/** Today's hard-day controls (PRD X10), one tap each. */
export function DayModeCard({ dayKey }: { dayKey: DayKey }) {
  const { t } = useTranslation(NS)
  const flags = useLiveQuery(() => getDayFlags(db, dayKey), [dayKey])
  const items: DayFlag[] = ['hardDay', 'sick', 'restDay']
  return (
    <section aria-labelledby="day-mode" className="flex flex-col gap-3 rounded-lg bg-surface p-4">
      <div className="flex flex-col gap-0.5">
        <h2 id="day-mode" className="font-display text-title-3 text-ink">
          {t('dayMode.title')}
        </h2>
        <p className="text-footnote text-ink-2">{t('dayMode.body')}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {items.map((f) => {
          const on = !!flags?.[f]
          return (
            <button
              key={f}
              type="button"
              aria-pressed={on}
              onClick={() =>
                void setDayFlag(db, dayKey, f, !on).then(() => toast(!on ? t('dayMode.on', { mode: t(`dayMode.${f}`) }) : t('dayMode.off')))
              }
              className={cx(
                'flex h-10 items-center rounded-full px-4 text-subhead transition-colors duration-base',
                on ? 'bg-lavender-ink font-semibold text-on-accent' : 'bg-lavender-fill text-lavender-ink',
              )}
            >
              {t(`dayMode.${f}`)}
            </button>
          )
        })}
      </div>
    </section>
  )
}

/** `#/m/habits` (PRD M06 + X10): consistency first, flexible streak second, the day mode on top. */
export function HabitsScreen() {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const { dayKey } = useToday()
  const views = useHabits(dayKey)
  return (
    <Page
      title={t('title')}
      variant="sub"
      backLabel={tc('tabs.today')}
      backTo="/"
      actions={<IconButton icon={Plus} label={t('add')} onClick={() => openModuleSheet('habits', 'edit', {})} />}
    >
      <DayModeCard dayKey={dayKey} />
      {views && views.length === 0 && (
        <EmptyState
          icon={Repeat}
          family="sage"
          body={t('empty')}
          action={
            <Button icon={Plus} onClick={() => openModuleSheet('habits', 'edit', {})}>
              {t('add')}
            </Button>
          }
        />
      )}
      {views?.map((v) => (
        <HabitCard key={v.habit.id} view={v} dayKey={dayKey} />
      ))}
      {views && views.length > 0 && (
        <Button variant="surface" icon={Plus} onClick={() => openModuleSheet('habits', 'edit', {})}>
          {t('add')}
        </Button>
      )}
    </Page>
  )
}
