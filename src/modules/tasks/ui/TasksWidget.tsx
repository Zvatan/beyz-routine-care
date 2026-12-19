import { useLiveQuery } from 'dexie-react-hooks'
import { Check, CircleCheck, Plus } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import { openModuleSheet } from '../../../core/modules/lights'
import type { WidgetProps } from '../../../core/modules/types'
import { WidgetCard } from '../../../design/components/WidgetCard'
import { cx } from '../../../design/cx'
import { ICON_SIZE } from '../../../design/icon'
import { completionsBetween, openTasks } from '../data/repo'
import { todayView } from '../domain/tasks'
import { NS } from '../i18n'
import { useTaskActions } from './useTaskActions'

/** Bugün widget (PRD M02 catalogue "Görevler"): what is left today, overdue first, ticked off right here. */
export default function TasksWidget({ size, dayKey }: WidgetProps) {
  const { t } = useTranslation(NS)
  const actions = useTaskActions(dayKey)
  const [ticking, setTicking] = useState<string | null>(null)
  const data = useLiveQuery(async () => {
    const [open, done] = await Promise.all([openTasks(db), completionsBetween(db, dayKey, dayKey)])
    return { view: todayView(open, dayKey), doneCount: done.length }
  }, [dayKey])
  const rows = data ? [...data.view.overdue, ...data.view.today] : []
  const shown = rows.slice(0, size === 'L' ? 7 : 3)
  const status = !data
    ? ''
    : rows.length
      ? [
          t('widget.left', { count: rows.length }),
          data.view.overdue.length ? t('widget.overdue', { count: data.view.overdue.length }) : null,
        ]
          .filter(Boolean)
          .join(' · ')
      : data.doneCount
        ? t('widget.allDone')
        : t('widget.empty')

  return (
    <WidgetCard family="neutral" icon={CircleCheck} title={t('title')} to="/m/tasks" size={size}>
      <div className="flex flex-1 flex-col gap-1">
        <p className="text-footnote text-ink-2">{status}</p>
        <ul className="flex min-h-0 flex-1 flex-col">
          {shown.map((task) => (
            <li key={task.id} className="flex items-center gap-2">
              <button
                type="button"
                aria-label={t('actions.toggle', { title: task.title })}
                onClick={() => {
                  setTicking(task.id)
                  void actions.complete(task).finally(() => setTicking(null))
                }}
                className="-ms-2.5 flex size-11 shrink-0 items-center justify-center"
              >
                <span
                  aria-hidden
                  className={cx(
                    'flex size-5.5 items-center justify-center rounded-full border-2',
                    ticking === task.id ? 'border-transparent bg-sage-pop text-on-pop' : 'border-ink-3',
                  )}
                >
                  {ticking === task.id && <Check size={ICON_SIZE.s} strokeWidth={3} />}
                </span>
              </button>
              <button
                type="button"
                onClick={() => openModuleSheet('tasks', 'edit', { id: task.id })}
                className="min-w-0 flex-1 truncate py-2 text-start text-subhead text-ink"
              >
                {task.title}
              </button>
              {task.dueTime && <span className="shrink-0 text-footnote text-ink-3 tabular">{task.dueTime}</span>}
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => openModuleSheet('tasks', 'edit', { dueDayKey: dayKey })}
          className="mt-auto flex h-10 items-center justify-center gap-1 self-start rounded-full bg-surface-2 px-4 text-subhead font-semibold text-ink transition-transform duration-base ease-spring active:scale-95"
        >
          <Plus aria-hidden size={ICON_SIZE.s} strokeWidth={2.5} />
          {t('add')}
        </button>
      </div>
    </WidgetCard>
  )
}
