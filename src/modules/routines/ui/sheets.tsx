import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowUp, Check, ChevronLeft, Pause, Play, Plus, RotateCcw, Trash, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import { isLive } from '../../../core/db/repo'
import type { RoutineRecord } from '../../../core/db/types'
import { useToday } from '../../../core/hooks/useToday'
import { weekdayOptions } from '../../../core/i18n/format'
import type { ModuleSheetProps } from '../../../core/modules/types'
import { isDayKey } from '../../../core/time'
import { Bloom } from '../../../design/components/Bloom'
import { Button, IconButton } from '../../../design/components/Button'
import { Field, SelectInput, TextInput } from '../../../design/components/Field'
import { SegmentedControl } from '../../../design/components/SegmentedControl'
import { Sheet } from '../../../design/components/Sheet'
import { toast } from '../../../design/components/toast'
import { Toggle } from '../../../design/components/Toggle'
import { cx } from '../../../design/cx'
import { FAMILY } from '../../../design/family'
import { ICON_SIZE } from '../../../design/icon'
import { getRoutine, removeRoutine, runOf, saveRoutine } from '../data/repo'
import { nextStepIndex, runProgress } from '../domain/routines'
import { NS } from '../i18n'
import { linkKey, TIME_FAMILY, useAvailableLinks, useLinkLabel, useStepToggle } from './shared'

const TIMES = ['morning', 'midday', 'evening', 'custom'] as const
const DURATIONS = [1, 2, 3, 5, 10, 15, 20, 30] as const
type Step = RoutineRecord['steps'][number]

/** Routine editor (PRD M05): name, time of day, days, ordered steps with optional duration and module link, reminder. */
export function RoutineEditorSheet({ open, onClose, props }: ModuleSheetProps) {
  const { t } = useTranslation(NS)
  const id = typeof props.id === 'string' ? props.id : null
  const routine = useLiveQuery(async () => (id ? ((await getRoutine(db, id)) ?? null) : null), [id])
  if (routine === undefined)
    return (
      <Sheet open={open} onClose={onClose} title={t('editTitle')}>
        {null}
      </Sheet>
    )
  return <RoutineEditor key={id ?? 'new'} routine={routine ?? undefined} open={open} onClose={onClose} />
}

function RoutineEditor({ routine, open, onClose }: { routine?: RoutineRecord; open: boolean; onClose: () => void }) {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const links = useAvailableLinks()
  const linkLabel = useLinkLabel()
  const [name, setName] = useState(routine?.name ?? '')
  const [timeOfDay, setTimeOfDay] = useState<RoutineRecord['timeOfDay']>(routine?.timeOfDay ?? 'morning')
  const [time, setTime] = useState(routine?.time ?? '08:00')
  const [days, setDays] = useState<number[]>(routine?.days ?? [])
  const [steps, setSteps] = useState<Step[]>(routine?.steps.length ? routine.steps : [{ id: crypto.randomUUID(), text: '' }])
  const [reminder, setReminder] = useState(routine?.reminder ?? false)

  const updateStep = (i: number, patch: Partial<Step>) => setSteps((s) => s.map((x, k) => (k === i ? { ...x, ...patch } : x)))
  const canSave = name.trim() && steps.some((s) => s.text.trim())

  async function save() {
    if (!canSave) return
    await saveRoutine(db, { id: routine?.id, name, timeOfDay, time: timeOfDay === 'custom' ? time : undefined, days, steps, reminder })
    toast(t('toast.saved'))
    onClose()
  }
  async function remove() {
    if (!routine) return
    const undo = await removeRoutine(db, routine.id)
    toast(t('toast.deleted'), { action: { label: tc('common.undo'), onPress: () => void undo() } })
    onClose()
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      detent="large"
      title={routine ? t('editTitle') : t('new')}
      footer={
        <div className="flex flex-col gap-2">
          <Button size="full" disabled={!canSave} onClick={() => void save()}>
            {tc('common.save')}
          </Button>
          {routine && (
            <Button size="full" variant="secondary" icon={Trash} onClick={() => void remove()}>
              {tc('common.delete')}
            </Button>
          )}
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        <Field label={t('fields.name')}>
          {(fid) => (
            <TextInput
              id={fid}
              value={name}
              autoFocus={!routine}
              maxLength={60}
              placeholder={t('fields.namePlaceholder')}
              onChange={(e) => setName(e.currentTarget.value)}
            />
          )}
        </Field>
        <div className="flex flex-col gap-1.5">
          <span className="text-footnote font-semibold text-ink-2">{t('fields.timeOfDay')}</span>
          <SegmentedControl
            label={t('fields.timeOfDay')}
            value={timeOfDay}
            onChange={setTimeOfDay}
            options={TIMES.map((v) => ({ value: v, label: t(`times.${v}`) }))}
          />
        </div>
        {timeOfDay === 'custom' && (
          <Field label={t('fields.time')}>
            {(fid) => (
              <TextInput
                id={fid}
                type="time"
                value={time}
                onChange={(e) => setTime(e.currentTarget.value || '08:00')}
                className="tabular"
              />
            )}
          </Field>
        )}
        <div role="group" aria-label={t('fields.days')} className="flex flex-col gap-1.5">
          <span className="text-footnote font-semibold text-ink-2">{t('fields.days')}</span>
          <div className="flex flex-wrap gap-1.5">
            {weekdayOptions().map((o) => {
              const on = days.includes(o.value)
              return (
                <button
                  key={o.value}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setDays((d) => (on ? d.filter((x) => x !== o.value) : [...d, o.value]))}
                  className={cx(
                    'flex h-10 min-w-11 items-center justify-center rounded-full px-3 text-subhead',
                    on ? 'bg-ink font-semibold text-surface' : 'bg-surface-2 text-ink-2',
                  )}
                >
                  {o.label}
                </button>
              )
            })}
          </div>
          <p className="text-footnote text-ink-3">{days.length ? '' : t('fields.daysHint')}</p>
        </div>

        <section aria-label={t('fields.steps')} className="flex flex-col gap-2">
          <span className="text-footnote font-semibold text-ink-2">{t('fields.steps')}</span>
          <ol className="flex flex-col gap-3">
            {steps.map((s, i) => (
              <li key={s.id} className="flex flex-col gap-2 rounded-md bg-surface-2 p-3">
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden
                    className="flex size-7 shrink-0 items-center justify-center rounded-full bg-surface font-display text-subhead text-ink"
                  >
                    {i + 1}
                  </span>
                  <TextInput
                    value={s.text}
                    aria-label={`${t('fields.stepPlaceholder')} ${i + 1}`}
                    placeholder={t('fields.stepPlaceholder')}
                    maxLength={80}
                    onChange={(e) => updateStep(i, { text: e.currentTarget.value })}
                    className="bg-surface"
                  />
                  {i > 0 && (
                    <IconButton
                      icon={ArrowUp}
                      tone="muted"
                      label={t('fields.moveUp', { text: s.text || i + 1 })}
                      onClick={() => setSteps((x) => x.map((v, k) => (k === i - 1 ? s : k === i ? (x[i - 1] ?? v) : v)))}
                    />
                  )}
                  <IconButton
                    icon={X}
                    tone="muted"
                    label={t('fields.removeStep', { text: s.text || i + 1 })}
                    onClick={() => setSteps((x) => x.filter((_, k) => k !== i))}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <SelectInput
                    aria-label={t('fields.duration')}
                    value={s.durationMin ?? ''}
                    onChange={(e) => updateStep(i, { durationMin: e.currentTarget.value ? Number(e.currentTarget.value) : undefined })}
                    className="bg-surface"
                  >
                    <option value="">{t('durations.none')}</option>
                    {DURATIONS.map((m) => (
                      <option key={m} value={m}>
                        {t('durations.minutes', { count: m })}
                      </option>
                    ))}
                  </SelectInput>
                  {links.length > 0 && (
                    <SelectInput
                      aria-label={t('fields.link')}
                      value={s.action ? linkKey(s.action) : ''}
                      onChange={(e) => updateStep(i, { action: links.find((l) => linkKey(l) === e.currentTarget.value) })}
                      className="bg-surface"
                    >
                      <option value="">{t('links.none')}</option>
                      {links.map((l) => (
                        <option key={linkKey(l)} value={linkKey(l)}>
                          {linkLabel(l)}
                        </option>
                      ))}
                    </SelectInput>
                  )}
                </div>
              </li>
            ))}
          </ol>
          <Button variant="secondary" icon={Plus} onClick={() => setSteps((x) => [...x, { id: crypto.randomUUID(), text: '' }])}>
            {t('fields.addStep')}
          </Button>
        </section>

        <label className="flex items-center justify-between gap-3 rounded-md bg-surface-2 px-4 py-3">
          <span className="flex flex-col">
            <span className="text-body text-ink">{t('fields.reminder')}</span>
            <span className="text-footnote text-ink-2">{t('fields.reminderHint')}</span>
          </span>
          <Toggle checked={reminder} onChange={setReminder} />
        </label>
      </div>
    </Sheet>
  )
}

const pad = (n: number) => String(n).padStart(2, '0')

/** Optional step timer: timestamp-based, so it stays right when the app was in the background. */
function StepTimer({ minutes }: { minutes: number }) {
  const { t } = useTranslation(NS)
  const total = minutes * 60_000
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [banked, setBanked] = useState(0)
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (startedAt === null) return
    const id = window.setInterval(() => setNow(Date.now()), 500)
    return () => window.clearInterval(id)
  }, [startedAt])
  const elapsed = banked + (startedAt === null ? 0 : now - startedAt)
  const left = Math.max(0, total - elapsed)
  const secs = Math.ceil(left / 1000)
  const label = `${pad(Math.floor(secs / 60))}:${pad(secs % 60)}`
  return (
    <div className="flex items-center gap-3">
      <span
        role="timer"
        aria-label={left ? t('run.timerLeft', { time: label }) : t('run.timerDone')}
        className="font-display text-num-display-l text-ink tabular"
      >
        {label}
      </span>
      {startedAt === null ? (
        <IconButton
          icon={Play}
          tone="ink"
          label={t('run.timerStart')}
          disabled={!left}
          onClick={() => {
            setNow(Date.now())
            setStartedAt(Date.now())
          }}
          className="bg-surface"
        />
      ) : (
        <IconButton
          icon={Pause}
          tone="ink"
          label={t('run.timerPause')}
          onClick={() => {
            setBanked(elapsed)
            setStartedAt(null)
          }}
          className="bg-surface"
        />
      )}
      <IconButton
        icon={RotateCcw}
        tone="muted"
        label={t('run.timerReset')}
        onClick={() => {
          setBanked(0)
          setStartedAt(null)
        }}
      />
    </div>
  )
}

/**
 * Run mode (PRD M05): one step at a time, big and calm, with an optional timer; "Tamam" ticks the step (running its
 * linked action), "Atla" moves on without ticking. Ends with the checklist so any step can still be corrected.
 */
export function RunSheet({ open, onClose, props }: ModuleSheetProps) {
  const { t } = useTranslation(NS)
  const { dayKey: today } = useToday()
  const id = typeof props.id === 'string' ? props.id : ''
  const dayKey = isDayKey(props.dayKey) ? props.dayKey : today
  const data = useLiveQuery(async () => {
    const routine = await getRoutine(db, id)
    return routine ? { routine, run: await runOf(db, id, dayKey) } : null
  }, [id, dayKey])
  if (data === undefined)
    return (
      <Sheet open={open} onClose={onClose} title={t('title')}>
        {null}
      </Sheet>
    )
  if (data === null || !isLive(data.routine)) return null
  return <Runner key={`${id}:${dayKey}`} routine={data.routine} run={data.run} dayKey={dayKey} open={open} onClose={onClose} />
}

function Runner({
  routine,
  run,
  dayKey,
  open,
  onClose,
}: {
  routine: RoutineRecord
  run?: { doneStepIds: string[] }
  dayKey: ReturnType<typeof useToday>['dayKey']
  open: boolean
  onClose: () => void
}) {
  const { t } = useTranslation(NS)
  const toggle = useStepToggle()
  const linkLabel = useLinkLabel()
  const [index, setIndex] = useState(() => nextStepIndex(routine, run))
  const [busy, setBusy] = useState(false)
  const family = TIME_FAMILY[routine.timeOfDay]
  const step = routine.steps[index]
  const done = new Set(run?.doneStepIds ?? [])
  const progress = runProgress(routine, run)

  async function tick(stepId: string, value: boolean) {
    const wasComplete = progress.total > 0 && progress.done === progress.total
    setBusy(true)
    try {
      const updated = await toggle(routine, stepId, dayKey, value)
      if (value && updated.completedAt && !wasComplete) toast(t('toast.completed', { name: routine.name }))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Sheet open={open} onClose={onClose} detent="large" title={routine.name}>
      <div className="flex flex-col gap-6">
        <div className="flex gap-1.5" aria-hidden>
          {routine.steps.map((s, i) => (
            <span
              key={s.id}
              className={cx('h-1.5 flex-1 rounded-full', done.has(s.id) ? FAMILY[family].inkBg : i === index ? 'bg-ink-3' : 'bg-surface-2')}
            />
          ))}
        </div>

        {step ? (
          <section aria-live="polite" className={cx('flex min-h-64 flex-col justify-between gap-6 rounded-lg p-5', FAMILY[family].fillBg)}>
            <div className="flex flex-col gap-2">
              <span className={cx('text-subhead font-semibold', FAMILY[family].inkText)}>
                {t('run.step', { index: index + 1, total: routine.steps.length })}
              </span>
              <h3 className="font-display text-title-1 text-ink">{step.text}</h3>
              {step.action && <p className="text-footnote text-ink-2">{t('run.linked', { label: linkLabel(step.action) })}</p>}
            </div>
            {step.durationMin ? <StepTimer key={step.id} minutes={step.durationMin} /> : null}
          </section>
        ) : (
          <section className="flex flex-col items-center gap-3 py-4 text-center">
            <Bloom className="size-22" fillClass={FAMILY[family].popFill}>
              <Check aria-hidden size={40} strokeWidth={2.5} className="text-on-pop" />
            </Bloom>
            <h3 className="font-display text-title-2 text-ink">{t('run.finishedTitle')}</h3>
            <p className="text-callout text-ink-2">{t('run.finishedBody', { done: progress.done, total: progress.total })}</p>
          </section>
        )}

        {step ? (
          <div className="flex flex-col gap-2">
            <Button size="full" icon={Check} disabled={busy} onClick={() => void tick(step.id, true).then(() => setIndex((i) => i + 1))}>
              {t('run.done')}
            </Button>
            <div className="flex items-center justify-between">
              <Button variant="text" icon={ChevronLeft} disabled={index === 0} onClick={() => setIndex((i) => Math.max(0, i - 1))}>
                {t('run.back')}
              </Button>
              <Button variant="text" onClick={() => setIndex((i) => i + 1)}>
                {t('run.skip')}
              </Button>
            </div>
          </div>
        ) : (
          <Button size="full" onClick={onClose}>
            {t('run.close')}
          </Button>
        )}

        <ul aria-label={t('fields.steps')} className="list-group overflow-hidden rounded-md bg-surface-2">
          {routine.steps.map((s, i) => {
            const on = done.has(s.id)
            return (
              <li key={s.id} className="list-row flex items-center">
                <button
                  type="button"
                  aria-pressed={on}
                  aria-label={t('stepToggle', { text: s.text })}
                  disabled={busy}
                  onClick={() => void tick(s.id, !on)}
                  className="flex size-12 shrink-0 items-center justify-center"
                >
                  <span
                    className={cx(
                      'flex size-6 items-center justify-center rounded-full',
                      on ? cx(FAMILY[family].popBg, 'text-on-pop') : 'border-2 border-ink-3',
                    )}
                  >
                    {on && <Check aria-hidden size={ICON_SIZE.s} strokeWidth={3} />}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setIndex(i)}
                  className="list-row-body flex min-h-12 flex-1 items-center gap-2 pe-4 text-start"
                >
                  <span className={cx('flex-1 text-body', on ? 'text-ink-2 line-through' : 'text-ink')}>{s.text}</span>
                  {s.durationMin ? (
                    <span className="text-footnote text-ink-3 tabular">{t('minutes', { count: s.durationMin })}</span>
                  ) : null}
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </Sheet>
  )
}
