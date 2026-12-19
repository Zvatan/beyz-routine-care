import { useLiveQuery } from 'dexie-react-hooks'
import { Check, Plus, Trash, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import { isLive } from '../../../core/db/repo'
import type { ColorFamily, RecurrenceRule, TaskRecord } from '../../../core/db/types'
import { useToday } from '../../../core/hooks/useToday'
import { weekdayOptions } from '../../../core/i18n/format'
import type { ModuleSheetProps } from '../../../core/modules/types'
import { dayKeyToDate, isDayKey, type DayKey } from '../../../core/time'
import { Button } from '../../../design/components/Button'
import { Field, SelectInput, TextArea, TextInput } from '../../../design/components/Field'
import { SegmentedControl } from '../../../design/components/SegmentedControl'
import { Sheet } from '../../../design/components/Sheet'
import { toast } from '../../../design/components/toast'
import { cx } from '../../../design/cx'
import { FAMILY } from '../../../design/family'
import { ICON_SIZE, ICON_STROKE } from '../../../design/icon'
import { addSubtask, addTask, listLists, removeList, removeTaskTree, saveList, subtasksOf, toggleSubtask, updateTask } from '../data/repo'
import { NS } from '../i18n'
import { quickDates, recurrenceSummary } from './format'

const DURATIONS = [15, 30, 45, 60, 90, 120] as const
const REMINDERS = [0, 10, 30, 60] as const
const REPEAT_TYPES = ['none', 'daily', 'weekdays', 'monthDay', 'yearly', 'everyNDays', 'afterCompletion'] as const
type RepeatType = (typeof REPEAT_TYPES)[number]
const LIST_COLORS: ColorFamily[] = ['rose', 'sand', 'sun', 'sage', 'sky', 'lavender']

interface Draft {
  title: string
  notes: string
  dueDayKey?: DayKey
  dueTime?: string
  priority: TaskRecord['priority']
  listId?: string
  tags: string
  durationMin?: number
  reminderOffsetMin?: number
  repeat: RepeatType
  days: number[]
  n: number
  monthDay: number
}

function fromTask(task: TaskRecord | undefined, preset: Record<string, unknown>): Draft {
  const rule = task?.recurrence
  const presetDay = isDayKey(preset.dueDayKey) ? preset.dueDayKey : undefined
  const due = task?.dueDayKey ?? presetDay
  return {
    title: task?.title ?? '',
    notes: task?.notes ?? '',
    dueDayKey: due,
    dueTime: task?.dueTime ?? (typeof preset.dueTime === 'string' ? preset.dueTime : undefined),
    priority: task?.priority ?? 0,
    listId: task?.listId ?? (typeof preset.listId === 'string' ? preset.listId : undefined),
    tags: task?.tags.join(', ') ?? '',
    durationMin: task?.durationMin,
    reminderOffsetMin: task?.reminderOffsetMin,
    repeat: rule && rule.type !== 'cyclic' ? rule.type : 'none',
    days: rule?.days ?? (due ? [dayKeyToDate(due).getDay()] : [1]),
    n: rule?.n ?? 2,
    monthDay: rule?.monthDay ?? (due ? dayKeyToDate(due).getDate() : 1),
  }
}

function toRule(d: Draft, anchor: DayKey): RecurrenceRule | undefined {
  switch (d.repeat) {
    case 'none':
      return undefined
    case 'weekdays':
      return {
        type: 'weekdays',
        days: d.days.length ? d.days : [dayKeyToDate(anchor).getDay()],
        anchorDayKey: anchor,
      }
    case 'monthDay':
      return { type: 'monthDay', monthDay: d.monthDay, anchorDayKey: anchor }
    case 'everyNDays':
    case 'afterCompletion':
      return { type: d.repeat, n: Math.max(1, d.n), anchorDayKey: anchor }
    default:
      return { type: d.repeat, anchorDayKey: anchor }
  }
}

/** Chip-style choice button used for dates, weekdays and colours. */
function Chip({ on, onClick, children, label }: { on: boolean; onClick: () => void; children: ReactNode; label?: string }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={label}
      onClick={onClick}
      className={cx(
        'flex h-10 min-w-10 items-center justify-center gap-1 rounded-full px-3.5 text-subhead transition-colors duration-base',
        on ? 'bg-ink font-semibold text-surface' : 'bg-surface-2 text-ink-2',
      )}
    >
      {on && <Check aria-hidden size={ICON_SIZE.s} strokeWidth={2.5} />}
      {children}
    </button>
  )
}

/**
 * Task editor (PRD M04 fields): title, date and time, priority, list, tags, estimate, reminder, repeat rule, notes and
 * subtasks. Opens empty (`props` may preset `dueDayKey`, `dueTime`, `listId`) or with `props.id`.
 */
export function TaskEditorSheet({ open, onClose, props }: ModuleSheetProps) {
  const { t } = useTranslation(NS)
  const id = typeof props.id === 'string' ? props.id : null
  const task = useLiveQuery(async () => (id ? ((await db.tasks.get(id)) ?? null) : null), [id])
  // An existing task fills the form once it has loaded; the form keeps its own draft from then on
  if (task === undefined)
    return (
      <Sheet open={open} onClose={onClose} title={t('editTitle')}>
        {null}
      </Sheet>
    )
  return (
    <TaskEditor key={id ?? 'new'} id={id} task={task && isLive(task) ? task : undefined} open={open} onClose={onClose} preset={props} />
  )
}

function TaskEditor({
  id,
  task,
  open,
  onClose,
  preset,
}: {
  id: string | null
  task?: TaskRecord
  open: boolean
  onClose: () => void
  preset: Record<string, unknown>
}) {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const { dayKey: today } = useToday()
  const lists = useLiveQuery(() => listLists(db), [])
  const subtasks = useLiveQuery(async () => (id ? subtasksOf(db, id) : []), [id])
  const [draft, setDraft] = useState<Draft>(() => fromTask(task, preset))
  const [newSubs, setNewSubs] = useState<string[]>([])
  const [subText, setSubText] = useState('')

  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }))
  const rulePreview = draft.repeat !== 'none' ? toRule(draft, draft.dueDayKey ?? today) : undefined

  async function save() {
    if (!draft.title.trim()) return
    const due = draft.dueDayKey ?? (draft.repeat !== 'none' ? today : undefined)
    const fields = {
      title: draft.title,
      notes: draft.notes.trim() || undefined,
      dueDayKey: due,
      dueTime: due ? draft.dueTime : undefined,
      priority: draft.priority,
      listId: draft.listId,
      tags: draft.tags
        .split(',')
        .map((x) => x.trim().replace(/^#/, ''))
        .filter(Boolean),
      durationMin: draft.durationMin,
      reminderOffsetMin: due && draft.dueTime ? draft.reminderOffsetMin : undefined,
      recurrence: due ? toRule(draft, due) : undefined,
    }
    if (id) {
      await updateTask(db, id, fields)
      toast(t('toast.updated'))
    } else {
      const { id: newId, undo } = await addTask(db, fields)
      for (const s of newSubs) await addSubtask(db, newId, s)
      toast(t('toast.added'), {
        action: { label: tc('common.undo'), onPress: () => void undo() },
      })
    }
    onClose()
  }

  async function remove() {
    if (!id) return
    const undo = await removeTaskTree(db, id)
    toast(t('toast.deleted'), {
      action: { label: tc('common.undo'), onPress: () => void undo() },
    })
    onClose()
  }

  async function addSub() {
    const text = subText.trim()
    if (!text) return
    if (id) await addSubtask(db, id, text)
    else setNewSubs((s) => [...s, text])
    setSubText('')
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      detent="large"
      title={id ? t('editTitle') : t('new')}
      footer={
        <div className="flex flex-col gap-2">
          <Button size="full" disabled={!draft.title.trim()} onClick={() => void save()}>
            {tc('common.save')}
          </Button>
          {id && (
            <Button size="full" variant="secondary" icon={Trash} onClick={() => void remove()}>
              {tc('common.delete')}
            </Button>
          )}
        </div>
      }
    >
      <form
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault()
          void save()
        }}
      >
        <Field label={t('fields.title')}>
          {(fid) => (
            <TextInput
              id={fid}
              value={draft.title}
              autoFocus={!id}
              maxLength={200}
              placeholder={t('fields.titlePlaceholder')}
              enterKeyHint="done"
              onChange={(e) => set({ title: e.currentTarget.value })}
            />
          )}
        </Field>

        <Field label={t('fields.date')}>
          {(fid) => (
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap gap-2">
                {quickDates(today).map((q) => (
                  <Chip key={q.key} on={draft.dueDayKey === q.dayKey} onClick={() => set({ dueDayKey: q.dayKey })}>
                    {t(`dateChips.${q.key}`)}
                  </Chip>
                ))}
                <Chip
                  on={!draft.dueDayKey}
                  onClick={() =>
                    set({
                      dueDayKey: undefined,
                      dueTime: undefined,
                      repeat: 'none',
                    })
                  }
                >
                  {t('fields.noDate')}
                </Chip>
              </div>
              <TextInput
                id={fid}
                type="date"
                value={draft.dueDayKey ?? ''}
                onChange={(e) => {
                  const v = e.currentTarget.value
                  set({ dueDayKey: isDayKey(v) ? v : undefined })
                }}
                className="tabular"
              />
            </div>
          )}
        </Field>

        {draft.dueDayKey && (
          <Field label={t('fields.time')}>
            {(fid) => (
              <div className="flex items-center gap-2">
                <TextInput
                  id={fid}
                  type="time"
                  value={draft.dueTime ?? ''}
                  onChange={(e) => set({ dueTime: e.currentTarget.value || undefined })}
                  className="tabular"
                />
                {draft.dueTime && (
                  <button
                    type="button"
                    aria-label={t('fields.clearTime')}
                    onClick={() => set({ dueTime: undefined, reminderOffsetMin: undefined })}
                    className="flex size-11 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink-2"
                  >
                    <X aria-hidden size={ICON_SIZE.m} strokeWidth={ICON_STROKE} />
                  </button>
                )}
              </div>
            )}
          </Field>
        )}

        <div className="flex flex-col gap-1.5">
          <span className="text-footnote font-semibold text-ink-2">{t('fields.priority')}</span>
          <SegmentedControl
            label={t('fields.priority')}
            value={String(draft.priority)}
            onChange={(v) => set({ priority: Number(v) as TaskRecord['priority'] })}
            options={(['0', '1', '2', '3'] as const).map((v) => ({
              value: v,
              label: t(`priorities.${v}`),
            }))}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label={t('fields.list')}>
            {(fid) => (
              <SelectInput id={fid} value={draft.listId ?? ''} onChange={(e) => set({ listId: e.currentTarget.value || undefined })}>
                <option value="">{t('inbox')}</option>
                {lists?.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </SelectInput>
            )}
          </Field>
          <Field label={t('fields.duration')}>
            {(fid) => (
              <SelectInput
                id={fid}
                value={draft.durationMin ?? ''}
                onChange={(e) =>
                  set({
                    durationMin: e.currentTarget.value ? Number(e.currentTarget.value) : undefined,
                  })
                }
              >
                <option value="">{t('durations.none')}</option>
                {DURATIONS.map((m) => (
                  <option key={m} value={m}>
                    {t('durations.minutes', { count: m })}
                  </option>
                ))}
              </SelectInput>
            )}
          </Field>
        </div>

        {draft.dueDayKey && (
          <Field label={t('fields.reminder')} hint={draft.dueTime ? t('reminders.note') : t('reminders.needsTime')}>
            {(fid) => (
              <SelectInput
                id={fid}
                disabled={!draft.dueTime}
                value={draft.reminderOffsetMin ?? ''}
                onChange={(e) =>
                  set({
                    reminderOffsetMin: e.currentTarget.value === '' ? undefined : Number(e.currentTarget.value),
                  })
                }
              >
                <option value="">{t('reminders.none')}</option>
                {REMINDERS.map((m) => (
                  <option key={m} value={m}>
                    {m === 0 ? t('reminders.atTime') : t('reminders.before', { count: m })}
                  </option>
                ))}
              </SelectInput>
            )}
          </Field>
        )}

        <Field label={t('fields.repeat')} hint={rulePreview ? recurrenceSummary(rulePreview) : undefined}>
          {(fid) => (
            <SelectInput id={fid} value={draft.repeat} onChange={(e) => set({ repeat: e.currentTarget.value as RepeatType })}>
              {REPEAT_TYPES.map((r) => (
                <option key={r} value={r}>
                  {t(`repeat.${r}`)}
                </option>
              ))}
            </SelectInput>
          )}
        </Field>
        {draft.repeat === 'weekdays' && (
          <div role="group" aria-label={t('repeat.days')} className="flex flex-wrap gap-1.5">
            {weekdayOptions().map((o) => (
              <Chip
                key={o.value}
                on={draft.days.includes(o.value)}
                onClick={() =>
                  set({
                    days: draft.days.includes(o.value) ? draft.days.filter((x) => x !== o.value) : [...draft.days, o.value],
                  })
                }
              >
                {o.label}
              </Chip>
            ))}
          </div>
        )}
        {draft.repeat === 'monthDay' && (
          <Field label={t('repeat.monthDayLabel')} hint={t('repeat.monthDayHint')}>
            {(fid) => (
              <TextInput
                id={fid}
                type="number"
                inputMode="numeric"
                min={1}
                max={31}
                value={draft.monthDay}
                onChange={(e) =>
                  set({
                    monthDay: Math.min(31, Math.max(1, Number(e.currentTarget.value) || 1)),
                  })
                }
              />
            )}
          </Field>
        )}
        {(draft.repeat === 'everyNDays' || draft.repeat === 'afterCompletion') && (
          <Field label={t('repeat.n')}>
            {(fid) => (
              <TextInput
                id={fid}
                type="number"
                inputMode="numeric"
                min={1}
                max={365}
                value={draft.n}
                onChange={(e) =>
                  set({
                    n: Math.min(365, Math.max(1, Number(e.currentTarget.value) || 1)),
                  })
                }
              />
            )}
          </Field>
        )}

        <Field label={t('fields.tags')} hint={t('fields.tagsHint')}>
          {(fid) => <TextInput id={fid} value={draft.tags} onChange={(e) => set({ tags: e.currentTarget.value })} autoCapitalize="none" />}
        </Field>

        <Field label={t('fields.notes')}>
          {(fid) => <TextArea id={fid} value={draft.notes} maxLength={2000} onChange={(e) => set({ notes: e.currentTarget.value })} />}
        </Field>

        <section aria-label={t('fields.subtasks')} className="flex flex-col gap-2">
          <span className="text-footnote font-semibold text-ink-2">{t('fields.subtasks')}</span>
          <ul className="flex flex-col gap-1">
            {subtasks?.map((s) => (
              <li key={s.id} className="flex items-center gap-2">
                <button
                  type="button"
                  aria-pressed={s.status === 'done'}
                  aria-label={t('actions.toggleSub', { title: s.title })}
                  onClick={() => void toggleSubtask(db, s.id, s.status !== 'done')}
                  className="flex size-11 items-center justify-center"
                >
                  <span
                    className={cx(
                      'flex size-5.5 items-center justify-center rounded-full border-2',
                      s.status === 'done' ? 'border-transparent bg-sage-pop text-on-pop' : 'border-ink-3',
                    )}
                  >
                    {s.status === 'done' && <Check aria-hidden size={ICON_SIZE.s} strokeWidth={3} />}
                  </span>
                </button>
                <span className={cx('flex-1 text-body', s.status === 'done' ? 'text-ink-3 line-through' : 'text-ink')}>{s.title}</span>
                <button
                  type="button"
                  aria-label={tc('common.delete')}
                  onClick={() => void removeTaskTree(db, s.id)}
                  className="flex size-11 items-center justify-center text-ink-3"
                >
                  <X aria-hidden size={ICON_SIZE.m} strokeWidth={ICON_STROKE} />
                </button>
              </li>
            ))}
            {newSubs.map((s, i) => (
              <li key={`${i}-${s}`} className="flex items-center gap-2 ps-3">
                <span aria-hidden className="size-5.5 rounded-full border-2 border-ink-3" />
                <span className="flex-1 px-2 text-body text-ink">{s}</span>
                <button
                  type="button"
                  aria-label={tc('common.delete')}
                  onClick={() => setNewSubs((x) => x.filter((_, k) => k !== i))}
                  className="flex size-11 items-center justify-center text-ink-3"
                >
                  <X aria-hidden size={ICON_SIZE.m} strokeWidth={ICON_STROKE} />
                </button>
              </li>
            ))}
          </ul>
          <div className="flex gap-2">
            <TextInput
              value={subText}
              aria-label={t('fields.addSubtask')}
              placeholder={t('fields.subtaskPlaceholder')}
              onChange={(e) => setSubText(e.currentTarget.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  void addSub()
                }
              }}
            />
            <button
              type="button"
              aria-label={t('fields.addSubtask')}
              onClick={() => void addSub()}
              className="flex size-11 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink"
            >
              <Plus aria-hidden size={ICON_SIZE.m} strokeWidth={ICON_STROKE} />
            </button>
          </div>
        </section>
      </form>
    </Sheet>
  )
}

/** Create or rename a list and pick its colour (`props.id` edits). */
export function ListEditorSheet({ open, onClose, props }: ModuleSheetProps) {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const id = typeof props.id === 'string' ? props.id : null
  const existing = useLiveQuery(async () => (id ? ((await db.taskLists.get(id)) ?? null) : null), [id])
  const [name, setName] = useState<string | null>(null)
  const [family, setFamily] = useState<ColorFamily | null>(null)
  const value = name ?? existing?.name ?? ''
  const color = family ?? existing?.family ?? 'rose'

  async function save() {
    if (!value.trim()) return
    await saveList(db, { id: id ?? undefined, name: value, family: color })
    toast(tc('common.saved'))
    onClose()
  }
  async function remove() {
    if (!id) return
    const undo = await removeList(db, id)
    toast(t('toast.listDeleted'), {
      action: { label: tc('common.undo'), onPress: () => void undo() },
    })
    onClose()
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={id ? t('lists.edit') : t('lists.new')}
      footer={
        <div className="flex flex-col gap-2">
          <Button size="full" disabled={!value.trim()} onClick={() => void save()}>
            {tc('common.save')}
          </Button>
          {id && (
            <Button size="full" variant="secondary" icon={Trash} onClick={() => void remove()}>
              {tc('common.delete')}
            </Button>
          )}
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        <Field label={t('lists.name')}>
          {(fid) => (
            <TextInput
              id={fid}
              value={value}
              autoFocus={!id}
              maxLength={40}
              placeholder={t('lists.namePlaceholder')}
              onChange={(e) => setName(e.currentTarget.value)}
            />
          )}
        </Field>
        <div role="radiogroup" aria-label={t('lists.color')} className="flex flex-wrap gap-3">
          {LIST_COLORS.map((f) => (
            <button
              key={f}
              type="button"
              role="radio"
              aria-checked={color === f}
              aria-label={tc(`colors.${f}`)}
              onClick={() => setFamily(f)}
              className={cx(
                'flex size-11 items-center justify-center rounded-full',
                FAMILY[f].popBg,
                color === f && 'ring-2 ring-ink ring-offset-2 ring-offset-surface',
              )}
            >
              {color === f && <Check aria-hidden size={ICON_SIZE.m} strokeWidth={2.5} className="text-on-pop" />}
            </button>
          ))}
        </div>
      </div>
    </Sheet>
  )
}
