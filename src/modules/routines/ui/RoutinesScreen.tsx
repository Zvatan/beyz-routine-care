import { ListChecks, Pencil, Play, Plus, RotateCcw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useToday } from '../../../core/hooks/useToday'
import { weekdayOptions } from '../../../core/i18n/format'
import { openModuleSheet } from '../../../core/modules/lights'
import { Bloom } from '../../../design/components/Bloom'
import { Button, IconButton } from '../../../design/components/Button'
import { EmptyState } from '../../../design/components/EmptyState'
import { Page } from '../../../design/components/Page'
import { cx } from '../../../design/cx'
import { FAMILY } from '../../../design/family'
import { ICON_SIZE, ICON_STROKE } from '../../../design/icon'
import { routineMinutes } from '../domain/routines'
import { NS } from '../i18n'
import { TIME_FAMILY } from './shared'
import { useRoutinesDay } from './useRoutinesDay'

/** `#/m/routines` (PRD M05): one colour card per routine with today's progress, start/continue and edit. */
export function RoutinesScreen() {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const { dayKey } = useToday()
  const list = useRoutinesDay(dayKey)

  return (
    <Page
      title={t('title')}
      variant="sub"
      backLabel={tc('tabs.today')}
      backTo="/"
      actions={<IconButton icon={Plus} label={t('add')} onClick={() => openModuleSheet('routines', 'edit', {})} />}
    >
      {list && list.length === 0 && (
        <EmptyState
          icon={ListChecks}
          family="sage"
          body={t('empty')}
          action={
            <Button icon={Plus} onClick={() => openModuleSheet('routines', 'edit', {})}>
              {t('add')}
            </Button>
          }
        />
      )}
      {list?.map(({ routine, run, time, today, progress }) => {
        const family = TIME_FAMILY[routine.timeOfDay]
        const minutes = routineMinutes(routine)
        const days = routine.days.length
          ? weekdayOptions()
              .filter((o) => routine.days.includes(o.value))
              .map((o) => o.label)
              .join(', ')
          : t('everyDay')
        return (
          <article key={routine.id} className={cx('flex flex-col gap-4 rounded-lg p-4', FAMILY[family].fillBg)}>
            <header className="flex items-start gap-3">
              <Bloom className="size-11" fillClass="fill-surface">
                <ListChecks aria-hidden size={ICON_SIZE.m} strokeWidth={ICON_STROKE} className={FAMILY[family].inkText} />
              </Bloom>
              <div className="flex min-w-0 flex-1 flex-col">
                <h2 className="font-display text-title-3 text-ink">{routine.name}</h2>
                <p className="text-footnote text-ink-2 tabular">
                  {t(`times.${routine.timeOfDay}`)} · {time} · {days}
                  {minutes ? ` · ${t('minutes', { count: minutes })}` : ''}
                </p>
              </div>
              <IconButton
                icon={Pencil}
                tone="ink"
                label={t('editTitle')}
                onClick={() => openModuleSheet('routines', 'edit', { id: routine.id })}
              />
            </header>
            <ul className="flex flex-wrap gap-1.5">
              {routine.steps.map((s) => (
                <li
                  key={s.id}
                  className={cx(
                    'rounded-full px-3 py-1 text-footnote',
                    run?.doneStepIds.includes(s.id) ? cx(FAMILY[family].inkBg, 'text-on-accent') : 'bg-surface text-ink',
                  )}
                >
                  {s.text}
                </li>
              ))}
            </ul>
            <footer className="flex items-center justify-between gap-3">
              <span className="text-subhead font-semibold text-ink">
                {!today ? t('notToday') : run?.completedAt ? t('doneToday') : t('progress', { done: progress.done, total: progress.total })}
              </span>
              {today && (
                <button
                  type="button"
                  onClick={() => openModuleSheet('routines', 'run', { id: routine.id, dayKey })}
                  className="flex h-11 items-center gap-1.5 rounded-full bg-surface px-5 text-headline text-ink transition-transform duration-base ease-spring active:scale-96"
                >
                  {run?.completedAt ? (
                    <RotateCcw aria-hidden size={ICON_SIZE.s} strokeWidth={2.5} />
                  ) : (
                    <Play aria-hidden size={ICON_SIZE.s} strokeWidth={2.5} />
                  )}
                  {run?.completedAt ? t('again') : progress.done ? t('continue') : t('start')}
                </button>
              )}
            </footer>
          </article>
        )
      })}
      {list && list.length > 0 && (
        <Button variant="surface" icon={Plus} onClick={() => openModuleSheet('routines', 'edit', {})}>
          {t('add')}
        </Button>
      )}
    </Page>
  )
}
