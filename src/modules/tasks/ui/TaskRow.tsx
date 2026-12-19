import { CalendarArrowUp, Check, CircleCheck, Clock, Flag, Pencil, Repeat, Trash } from 'lucide-react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { TaskListRecord, TaskRecord } from '../../../core/db/types'
import { openModuleSheet } from '../../../core/modules/lights'
import type { DayKey } from '../../../core/time'
import { Button } from '../../../design/components/Button'
import { Sheet } from '../../../design/components/Sheet'
import { SwipeActions } from '../../../design/components/SwipeActions'
import { cx } from '../../../design/cx'
import { FAMILY } from '../../../design/family'
import { ICON_SIZE, ICON_STROKE } from '../../../design/icon'
import { subtaskProgress, taskBucket } from '../domain/tasks'
import { NS } from '../i18n'
import { dayLabel } from './format'
import { useTaskActions } from './useTaskActions'

const PRIORITY_TONE = {
  1: 'text-sky-ink',
  2: 'text-sand-ink',
  3: 'text-rose-ink',
} as const
const LONG_PRESS_MS = 500

interface TaskRowProps {
  task: TaskRecord
  today: DayKey
  list?: TaskListRecord
  subtasks?: readonly TaskRecord[]
  /** Show the due day in the meta line (upcoming / list views) */
  showDay?: boolean
}

/**
 * One task (PRD M04): tap the circle to complete, tap the row to edit, swipe right to complete, swipe left to snooze or
 * delete (with undo), long-press for the same actions as a menu. Overdue tasks carry a neutral "Gecikti" label.
 */
export function TaskRow({ task, today, list, subtasks = [], showDay = false }: TaskRowProps) {
  const { t } = useTranslation(NS)
  const actions = useTaskActions(today)
  const [menu, setMenu] = useState(false)
  const [ticking, setTicking] = useState(false)
  const press = useRef<number | null>(null)
  const longPressed = useRef(false)
  const bucket = taskBucket(task, today)
  const progress = subtaskProgress(subtasks)
  const family = list?.family ?? 'neutral'

  function startPress() {
    longPressed.current = false
    press.current = window.setTimeout(() => {
      longPressed.current = true
      setMenu(true)
    }, LONG_PRESS_MS)
  }
  const endPress = () => {
    if (press.current !== null) window.clearTimeout(press.current)
    press.current = null
  }

  async function tick() {
    setTicking(true)
    await actions.complete(task)
    setTicking(false)
  }

  const meta = [
    showDay && task.dueDayKey ? <span key="day">{dayLabel(task.dueDayKey, today)}</span> : null,
    task.dueTime ? (
      <span key="time" className="inline-flex items-center gap-1 tabular">
        <Clock aria-hidden size={ICON_SIZE.s} strokeWidth={ICON_STROKE} />
        {task.dueTime}
      </span>
    ) : null,
    bucket === 'overdue' ? (
      <span key="late" className="rounded-full bg-surface-2 px-2 text-ink-2">
        {t('overdueLabel')}
      </span>
    ) : null,
    list ? (
      <span key="list" className={cx('rounded-full px-2', FAMILY[list.family].fillBg, FAMILY[list.family].inkText)}>
        {list.name}
      </span>
    ) : null,
    task.recurrence ? <Repeat key="rep" aria-label={t('fields.repeat')} size={ICON_SIZE.s} strokeWidth={ICON_STROKE} /> : null,
    progress.total ? (
      <span key="sub" className="tabular">
        {progress.done}/{progress.total}
      </span>
    ) : null,
    ...task.tags.slice(0, 2).map((tag) => <span key={`tag-${tag}`}>#{tag}</span>),
  ].filter(Boolean)

  return (
    <>
      <SwipeActions
        leading={{
          label: t('actions.complete'),
          icon: Check,
          tone: 'complete',
          onPress: () => void actions.complete(task),
        }}
        trailing={[
          {
            label: t('actions.delete'),
            icon: Trash,
            tone: 'danger',
            onPress: () => void actions.remove(task),
          },
          {
            label: t('actions.snooze'),
            icon: CalendarArrowUp,
            tone: 'neutral',
            onPress: () => void actions.snooze(task),
          },
        ]}
      >
        <div className="flex min-h-14 items-center gap-1 ps-1.5">
          <button
            type="button"
            aria-label={t('actions.toggle', { title: task.title })}
            onClick={() => void tick()}
            className="relative flex size-11 shrink-0 items-center justify-center"
          >
            <span
              aria-hidden
              className={cx(
                'flex size-6 items-center justify-center rounded-full border-2 transition-colors duration-base',
                ticking
                  ? 'border-transparent bg-sage-pop text-on-pop'
                  : cx('border-current', family === 'neutral' ? 'text-ink-3' : FAMILY[family].inkText),
              )}
            >
              {ticking && <Check size={ICON_SIZE.s} strokeWidth={3} />}
            </span>
          </button>
          <div className="list-row-body flex min-w-0 flex-1 items-center gap-3 self-stretch pe-4">
            <button
              type="button"
              onClick={() => {
                if (!longPressed.current) openModuleSheet('tasks', 'edit', { id: task.id })
              }}
              onPointerDown={startPress}
              onPointerUp={endPress}
              onPointerLeave={endPress}
              onPointerCancel={endPress}
              onContextMenu={(e) => {
                e.preventDefault()
                setMenu(true)
              }}
              className="flex min-w-0 flex-1 flex-col items-start gap-0.5 py-3 text-start"
            >
              <span className={cx('text-body text-ink', ticking && 'text-ink-3 line-through')}>{task.title}</span>
              {meta.length > 0 && <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-footnote text-ink-3">{meta}</span>}
            </button>
            {task.priority > 0 && (
              <Flag
                role="img"
                aria-label={t('priorityLabel', {
                  priority: t(`priorities.${task.priority}`),
                })}
                size={ICON_SIZE.s}
                strokeWidth={ICON_STROKE}
                className={cx('shrink-0', PRIORITY_TONE[task.priority as 1 | 2 | 3])}
              />
            )}
          </div>
        </div>
      </SwipeActions>
      <Sheet open={menu} onClose={() => setMenu(false)} title={task.title}>
        <div className="flex flex-col gap-2">
          {[
            {
              icon: CircleCheck,
              label: t('actions.complete'),
              run: () => actions.complete(task),
            },
            {
              icon: CalendarArrowUp,
              label: t('actions.snooze'),
              run: () => actions.snooze(task),
            },
            {
              icon: Pencil,
              label: t('editTitle'),
              run: async () => openModuleSheet('tasks', 'edit', { id: task.id }),
            },
            {
              icon: Trash,
              label: t('actions.delete'),
              run: () => actions.remove(task),
            },
          ].map((a) => (
            <Button
              key={a.label}
              size="full"
              variant="secondary"
              icon={a.icon}
              onClick={() => {
                setMenu(false)
                void a.run()
              }}
            >
              {a.label}
            </Button>
          ))}
        </div>
      </Sheet>
    </>
  )
}
