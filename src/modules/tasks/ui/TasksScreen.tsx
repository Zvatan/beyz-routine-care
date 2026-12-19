import { useLiveQuery } from 'dexie-react-hooks'
import { CircleCheck, ListPlus, Pencil, Plus, RotateCcw } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import { isLive } from '../../../core/db/repo'
import type { TaskListRecord, TaskRecord } from '../../../core/db/types'
import { useToday } from '../../../core/hooks/useToday'
import { formatDayLong, formatTime } from '../../../core/i18n/format'
import { openModuleSheet } from '../../../core/modules/lights'
import { dayKeyToDate, type DayKey } from '../../../core/time'
import { Button, IconButton } from '../../../design/components/Button'
import { EmptyState } from '../../../design/components/EmptyState'
import { Page } from '../../../design/components/Page'
import { SectionTitle } from '../../../design/components/SectionTitle'
import { SegmentedControl } from '../../../design/components/SegmentedControl'
import { toast } from '../../../design/components/toast'
import { cx } from '../../../design/cx'
import { FAMILY } from '../../../design/family'
import { ICON_SIZE, ICON_STROKE } from '../../../design/icon'
import { listLists, recentlyDone, reopenTask } from '../data/repo'
import { compareTasks, todayView, upcomingView } from '../domain/tasks'
import { NS } from '../i18n'
import { dayHeading } from './format'
import { TaskRow } from './TaskRow'

type View = 'today' | 'upcoming' | 'lists' | 'done'
const VIEWS: View[] = ['today', 'upcoming', 'lists', 'done']

interface Data {
  open: TaskRecord[]
  lists: TaskListRecord[]
  subtasks: Map<string, TaskRecord[]>
}

function Group({ title, children, tone }: { title?: string; children: ReactNode; tone?: string }) {
  return (
    <section className="flex flex-col gap-2">
      {title && <SectionTitle className={tone}>{title}</SectionTitle>}
      <ul className="list-group overflow-hidden rounded-md bg-surface">{children}</ul>
    </section>
  )
}

/** `#/m/tasks` (PRD M04): Bugün (today + overdue), Yaklaşan, Listeler, Biten. */
export function TasksScreen() {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const { dayKey: today } = useToday()
  const [view, setView] = useState<View>('today')
  const data = useLiveQuery(async (): Promise<Data> => {
    const [all, lists] = await Promise.all([db.tasks.toArray(), listLists(db)])
    const live = all.filter(isLive)
    const subtasks = new Map<string, TaskRecord[]>()
    for (const s of live) if (s.parentId) subtasks.set(s.parentId, [...(subtasks.get(s.parentId) ?? []), s])
    return { open: live.filter((x) => x.status === 'open'), lists, subtasks }
  }, [])
  const done = useLiveQuery(() => (view === 'done' ? recentlyDone(db) : Promise.resolve(null)), [view])
  const listById = new Map(data?.lists.map((l) => [l.id, l]) ?? [])
  const row = (task: TaskRecord, showDay = false) => (
    <li key={task.id} className="list-row">
      <TaskRow
        task={task}
        today={today}
        list={task.listId ? listById.get(task.listId) : undefined}
        subtasks={data?.subtasks.get(task.id)}
        showDay={showDay}
      />
    </li>
  )
  const addTask = (preset: Record<string, unknown> = {}) => openModuleSheet('tasks', 'edit', preset)

  return (
    <Page
      title={t('title')}
      variant="sub"
      backLabel={tc('tabs.today')}
      backTo="/"
      actions={<IconButton icon={Plus} label={t('add')} onClick={() => addTask(view === 'today' ? { dueDayKey: today } : {})} />}
    >
      <SegmentedControl
        label={t('title')}
        value={view}
        onChange={setView}
        options={VIEWS.map((v) => ({ value: v, label: t(`views.${v}`) }))}
      />

      {data && view === 'today' && <TodayView data={data} today={today} row={row} onAdd={() => addTask({ dueDayKey: today })} />}

      {data && view === 'upcoming' && <UpcomingView open={data.open} today={today} row={row} />}

      {data && view === 'lists' && (
        <>
          {[undefined, ...data.lists].map((list) => {
            const tasks = data.open
              .filter(
                (x) => !x.parentId && (x.listId ?? undefined) === list?.id && !(list === undefined && x.listId && listById.has(x.listId)),
              )
              .sort((a, b) => (a.dueDayKey ?? '9').localeCompare(b.dueDayKey ?? '9') || compareTasks(a, b))
            const family = list?.family ?? 'neutral'
            return (
              <section
                key={list?.id ?? 'inbox'}
                className={cx('flex flex-col gap-2 rounded-lg p-2 pt-3', family === 'neutral' ? 'bg-surface-2' : FAMILY[family].fillBg)}
              >
                <div className="flex items-center justify-between gap-2 ps-2">
                  <h2 className={cx('font-display text-title-3', family === 'neutral' ? 'text-ink' : FAMILY[family].inkText)}>
                    {list?.name ?? t('inbox')}
                  </h2>
                  <div className="flex items-center">
                    {list && (
                      <IconButton
                        icon={Pencil}
                        tone="ink"
                        label={t('lists.edit')}
                        onClick={() => openModuleSheet('tasks', 'list', { id: list.id })}
                      />
                    )}
                    <IconButton icon={Plus} tone="ink" label={t('add')} onClick={() => addTask(list ? { listId: list.id } : {})} />
                  </div>
                </div>
                {tasks.length ? (
                  <ul className="list-group overflow-hidden rounded-md bg-surface">{tasks.map((x) => row(x, true))}</ul>
                ) : (
                  <p className="px-2 pb-2 text-footnote text-ink-2">{t('lists.empty')}</p>
                )}
              </section>
            )
          })}
          {data.lists.length === 0 && <p className="px-1 text-footnote text-ink-3">{t('lists.noLists')}</p>}
          <Button variant="surface" icon={ListPlus} onClick={() => openModuleSheet('tasks', 'list', {})}>
            {t('lists.new')}
          </Button>
        </>
      )}

      {view === 'done' &&
        (done && done.length ? (
          <Group>
            {done.map(({ completion, task }) => (
              <li key={completion.id} className="flex min-h-14 items-center gap-3 ps-4 pe-2">
                <CircleCheck aria-hidden size={ICON_SIZE.m} strokeWidth={ICON_STROKE} className="shrink-0 text-sage-ink" />
                <span className="flex min-w-0 flex-1 flex-col py-2">
                  <span className="text-body text-ink">{task.title}</span>
                  <span className="text-footnote text-ink-3">
                    {formatDayLong(dayKeyToDate(completion.dayKey))} {formatTime(completion.at)}
                  </span>
                </span>
                {task.status === 'done' && !task.recurrence && (
                  <IconButton
                    icon={RotateCcw}
                    tone="muted"
                    label={t('actions.reopen')}
                    onClick={() => void reopenTask(db, task.id).then(() => toast(t('toast.reopened')))}
                  />
                )}
              </li>
            ))}
          </Group>
        ) : (
          done && <EmptyState icon={CircleCheck} family="sage" body={t('doneEmpty')} />
        ))}
    </Page>
  )
}

function TodayView({ data, today, row, onAdd }: { data: Data; today: DayKey; row: (t: TaskRecord) => ReactNode; onAdd: () => void }) {
  const { t } = useTranslation(NS)
  const view = todayView(data.open, today)
  if (!view.overdue.length && !view.today.length) {
    return (
      <EmptyState
        icon={CircleCheck}
        family="sage"
        body={t('todayEmpty')}
        action={
          <Button icon={Plus} onClick={onAdd}>
            {t('add')}
          </Button>
        }
      />
    )
  }
  return (
    <>
      {view.overdue.length > 0 && <Group title={t('overdue')}>{view.overdue.map((x) => row(x))}</Group>}
      {view.today.length > 0 && <Group title={t('todayTasks')}>{view.today.map((x) => row(x))}</Group>}
      <Button variant="surface" icon={Plus} onClick={onAdd}>
        {t('add')}
      </Button>
    </>
  )
}

function UpcomingView({ open, today, row }: { open: TaskRecord[]; today: DayKey; row: (t: TaskRecord) => ReactNode }) {
  const { t } = useTranslation(NS)
  const groups = upcomingView(open, today)
  const someday = open.filter((x) => !x.parentId && !x.dueDayKey).sort(compareTasks)
  if (!groups.length && !someday.length) return <EmptyState icon={CircleCheck} family="sky" body={t('upcomingEmpty')} />
  return (
    <>
      {groups.map((g) => (
        <Group key={g.dayKey} title={dayHeading(g.dayKey, today)}>
          {g.tasks.map((x) => row(x))}
        </Group>
      ))}
      {someday.length > 0 && <Group title={t('someday')}>{someday.map((x) => row(x))}</Group>}
    </>
  )
}
