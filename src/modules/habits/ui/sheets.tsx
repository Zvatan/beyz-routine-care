import { useLiveQuery } from 'dexie-react-hooks'
import { Check, Trash } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import { getDayFlags, setDayFlag, type DayFlag } from '../../../core/dayflags/dayFlags'
import type { ColorFamily, HabitRecord, ModuleId } from '../../../core/db/types'
import { useToday } from '../../../core/hooks/useToday'
import { weekdayOptions } from '../../../core/i18n/format'
import { useModuleLights } from '../../../core/modules/lights'
import type { ModuleSheetProps } from '../../../core/modules/types'
import { isDayKey } from '../../../core/time'
import { Bloom } from '../../../design/components/Bloom'
import { Button } from '../../../design/components/Button'
import { Field, SelectInput, TextInput } from '../../../design/components/Field'
import { SegmentedControl } from '../../../design/components/SegmentedControl'
import { Sheet } from '../../../design/components/Sheet'
import { Stepper } from '../../../design/components/Stepper'
import { toast } from '../../../design/components/toast'
import { Toggle } from '../../../design/components/Toggle'
import { cx } from '../../../design/cx'
import { FAMILY } from '../../../design/family'
import { ICON_SIZE, ICON_STROKE } from '../../../design/icon'
import { getHabit, removeHabit, saveHabit, setDayValue, toggleSkip } from '../data/repo'
import { NS } from '../i18n'
import { HabitCheck } from './HabitCheck'
import { DayModeCard } from './HabitsScreen'
import { HabitIcon } from './HabitIcon'
import { HABIT_ICON_NAMES } from './icons'
import { useHabits } from './useHabits'

const KINDS = ['boolean', 'count', 'duration'] as const
const FREQS = ['daily', 'weekdays', 'timesPerWeek', 'timesPerMonth', 'everyNDays'] as const
const COLORS: ColorFamily[] = ['rose', 'sand', 'sun', 'sage', 'sky', 'lavender']

function Pill({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cx(
        'flex h-10 min-w-11 items-center justify-center rounded-full px-3 text-subhead',
        on ? 'bg-ink font-semibold text-surface' : 'bg-surface-2 text-ink-2',
      )}
    >
      {children}
    </button>
  )
}

/** Habit editor (PRD M06): kind, target, frequency, colour and icon, reminder, optional link to a module metric. */
export function HabitEditorSheet({ open, onClose, props }: ModuleSheetProps) {
  const { t } = useTranslation(NS)
  const id = typeof props.id === 'string' ? props.id : null
  const habit = useLiveQuery(async () => (id ? ((await getHabit(db, id)) ?? null) : null), [id])
  if (habit === undefined)
    return (
      <Sheet open={open} onClose={onClose} title={t('editTitle')}>
        {null}
      </Sheet>
    )
  return <HabitEditor key={id ?? 'new'} habit={habit ?? undefined} open={open} onClose={onClose} />
}

function HabitEditor({ habit, open, onClose }: { habit?: HabitRecord; open: boolean; onClose: () => void }) {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const { dayKey: today } = useToday()
  const { lights } = useModuleLights()
  const metrics = [...lights.entries()].flatMap(([moduleId, l]) =>
    Object.entries(l.metrics ?? {}).map(([metricId, m]) => ({
      key: `${moduleId}:${metricId}`,
      moduleId,
      metricId,
      label: m.label(),
      unit: m.unit,
    })),
  )
  const [name, setName] = useState(habit?.name ?? '')
  const [kind, setKind] = useState<HabitRecord['kind']>(habit?.kind ?? 'boolean')
  const [target, setTarget] = useState(habit?.target ?? 1)
  const [unit, setUnit] = useState(habit?.unit ?? '')
  const [freq, setFreq] = useState<HabitRecord['frequency']>(habit?.frequency ?? { type: 'daily' })
  const [family, setFamily] = useState<ColorFamily>(habit?.family ?? 'sage')
  const [icon, setIcon] = useState(habit?.icon ?? 'sprout')
  const [reminderTime, setReminderTime] = useState(habit?.reminderTime ?? '')
  const [link, setLink] = useState(habit?.linkedMetric ? `${habit.linkedMetric.moduleId}:${habit.linkedMetric.metricId}` : '')
  const [threshold, setThreshold] = useState(habit?.linkedMetric?.threshold ?? 100)
  const chosenMetric = metrics.find((m) => m.key === link)

  async function save() {
    if (!name.trim()) return
    await saveHabit(db, {
      id: habit?.id,
      name,
      icon,
      family,
      kind: chosenMetric ? 'boolean' : kind,
      target: chosenMetric || kind === 'boolean' ? 1 : target,
      unit: kind === 'count' ? unit.trim() || undefined : undefined,
      frequency: freq,
      startDayKey: habit?.startDayKey ?? today,
      reminderTime: reminderTime || undefined,
      linkedMetric: chosenMetric ? { moduleId: chosenMetric.moduleId as ModuleId, metricId: chosenMetric.metricId, threshold } : undefined,
    })
    toast(t('toast.saved'))
    onClose()
  }
  async function remove() {
    if (!habit) return
    const undo = await removeHabit(db, habit.id)
    toast(t('toast.deleted'), { action: { label: tc('common.undo'), onPress: () => void undo() } })
    onClose()
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      detent="large"
      title={habit ? t('editTitle') : t('new')}
      footer={
        <div className="flex flex-col gap-2">
          <Button size="full" disabled={!name.trim()} onClick={() => void save()}>
            {tc('common.save')}
          </Button>
          {habit && (
            <Button size="full" variant="secondary" icon={Trash} onClick={() => void remove()}>
              {tc('common.delete')}
            </Button>
          )}
        </div>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-3">
          <Bloom className="size-14" shape="blossom" fillClass={FAMILY[family].popFill}>
            <HabitIcon name={icon} aria-hidden size={ICON_SIZE.l} strokeWidth={ICON_STROKE} className="text-on-pop" />
          </Bloom>
          <Field label={t('fields.name')}>
            {(fid) => (
              <TextInput
                id={fid}
                value={name}
                autoFocus={!habit}
                maxLength={60}
                placeholder={t('fields.namePlaceholder')}
                onChange={(e) => setName(e.currentTarget.value)}
              />
            )}
          </Field>
        </div>

        <div role="radiogroup" aria-label={t('fields.color')} className="flex flex-wrap gap-2.5">
          {COLORS.map((f) => (
            <button
              key={f}
              type="button"
              role="radio"
              aria-checked={family === f}
              aria-label={tc(`colors.${f}`)}
              onClick={() => setFamily(f)}
              className={cx(
                'flex size-10 items-center justify-center rounded-full',
                FAMILY[f].popBg,
                family === f && 'ring-2 ring-ink ring-offset-2 ring-offset-surface',
              )}
            >
              {family === f && <Check aria-hidden size={ICON_SIZE.m} strokeWidth={2.5} className="text-on-pop" />}
            </button>
          ))}
        </div>
        <div role="radiogroup" aria-label={t('fields.icon')} className="grid grid-cols-6 gap-2">
          {HABIT_ICON_NAMES.map((n) => {
            return (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={icon === n}
                aria-label={n}
                onClick={() => setIcon(n)}
                className={cx(
                  'flex aspect-square items-center justify-center rounded-sm',
                  icon === n ? cx(FAMILY[family].fillBg, FAMILY[family].inkText, 'ring-2 ring-current') : 'bg-surface-2 text-ink-2',
                )}
              >
                <HabitIcon name={n} aria-hidden size={ICON_SIZE.m} strokeWidth={ICON_STROKE} />
              </button>
            )
          })}
        </div>

        {metrics.length > 0 && (
          <Field label={t('fields.link')} hint={t('fields.linkHint')}>
            {(fid) => (
              <SelectInput id={fid} value={link} onChange={(e) => setLink(e.currentTarget.value)}>
                <option value="">{t('fields.linkNone')}</option>
                {metrics.map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.label}
                  </option>
                ))}
              </SelectInput>
            )}
          </Field>
        )}
        {chosenMetric ? (
          <Stepper
            label={`${t('fields.threshold')} (${chosenMetric.unit})`}
            value={threshold}
            onChange={setThreshold}
            step={chosenMetric.unit === '%' ? 10 : chosenMetric.unit === 'ml' ? 250 : 30}
            min={chosenMetric.unit === '%' ? 10 : 30}
            max={chosenMetric.unit === '%' ? 200 : 5000}
            format={(v) => `${v} ${chosenMetric.unit}`}
            decrementLabel={tc('common.decrease')}
            incrementLabel={tc('common.increase')}
          />
        ) : (
          <>
            <div className="flex flex-col gap-1.5">
              <span className="text-footnote font-semibold text-ink-2">{t('fields.kind')}</span>
              <SegmentedControl
                label={t('fields.kind')}
                value={kind}
                onChange={setKind}
                options={KINDS.map((k) => ({ value: k, label: t(`kinds.${k}`) }))}
              />
            </div>
            {kind !== 'boolean' && (
              <div className="grid grid-cols-2 items-end gap-3">
                <Stepper
                  label={t('fields.target')}
                  value={target}
                  onChange={setTarget}
                  step={kind === 'duration' ? 5 : 1}
                  min={1}
                  max={kind === 'duration' ? 600 : 999}
                  format={(v) => (kind === 'duration' ? `${v} ${t('units.minutesShort')}` : String(v))}
                  decrementLabel={tc('common.decrease')}
                  incrementLabel={tc('common.increase')}
                />
                {kind === 'count' && (
                  <Field label={t('fields.unit')}>
                    {(fid) => (
                      <TextInput
                        id={fid}
                        value={unit}
                        maxLength={16}
                        placeholder={t('fields.unitPlaceholder')}
                        onChange={(e) => setUnit(e.currentTarget.value)}
                      />
                    )}
                  </Field>
                )}
              </div>
            )}
          </>
        )}

        <Field label={t('fields.frequency')}>
          {(fid) => (
            <SelectInput
              id={fid}
              value={freq.type}
              onChange={(e) => {
                const type = e.currentTarget.value as HabitRecord['frequency']['type']
                setFreq(
                  type === 'weekdays'
                    ? { type, days: [1, 3, 5] }
                    : type === 'timesPerWeek' || type === 'timesPerMonth'
                      ? { type, times: 3 }
                      : type === 'everyNDays'
                        ? { type, n: 2 }
                        : { type },
                )
              }}
            >
              {FREQS.map((f) => (
                <option key={f} value={f}>
                  {t(`frequency.${f}`)}
                </option>
              ))}
            </SelectInput>
          )}
        </Field>
        {freq.type === 'weekdays' && (
          <div role="group" aria-label={t('fields.days')} className="flex flex-wrap gap-1.5">
            {weekdayOptions().map((o) => {
              const days = freq.days ?? []
              return (
                <Pill
                  key={o.value}
                  on={days.includes(o.value)}
                  onClick={() =>
                    setFreq({ ...freq, days: days.includes(o.value) ? days.filter((d) => d !== o.value) : [...days, o.value] })
                  }
                >
                  {o.label}
                </Pill>
              )
            })}
          </div>
        )}
        {(freq.type === 'timesPerWeek' || freq.type === 'timesPerMonth') && (
          <Stepper
            label={t('fields.times')}
            value={freq.times ?? 3}
            onChange={(v) => setFreq({ ...freq, times: v })}
            step={1}
            min={1}
            max={freq.type === 'timesPerWeek' ? 7 : 31}
            format={String}
            decrementLabel={tc('common.decrease')}
            incrementLabel={tc('common.increase')}
          />
        )}
        {freq.type === 'everyNDays' && (
          <Stepper
            label={t('fields.n')}
            value={freq.n ?? 2}
            onChange={(v) => setFreq({ ...freq, n: v })}
            step={1}
            min={2}
            max={60}
            format={String}
            decrementLabel={tc('common.decrease')}
            incrementLabel={tc('common.increase')}
          />
        )}

        <Field label={t('fields.reminder')} hint={t('fields.reminderHint')}>
          {(fid) => (
            <TextInput
              id={fid}
              type="time"
              value={reminderTime}
              onChange={(e) => setReminderTime(e.currentTarget.value)}
              className="tabular"
            />
          )}
        </Field>
      </div>
    </Sheet>
  )
}

/** Exact amount for a count or duration habit, plus "İzin günü" for any habit (`props.id`, `props.dayKey`). */
export function LogSheet({ open, onClose, props }: ModuleSheetProps) {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const { dayKey: today } = useToday()
  const id = typeof props.id === 'string' ? props.id : ''
  const dayKey = isDayKey(props.dayKey) ? props.dayKey : today
  const data = useLiveQuery(async () => {
    const habit = await getHabit(db, id)
    const log = habit
      ? (await db.habitLogs.where('[habitId+dayKey]').equals([id, dayKey]).toArray()).find((l) => l.deletedAt == null)
      : undefined
    return habit ? { habit, log } : null
  }, [id, dayKey])
  const [value, setValue] = useState<number | null>(null)
  if (!data)
    return (
      <Sheet open={open} onClose={onClose} title={t('fields.name')}>
        {null}
      </Sheet>
    )
  const { habit, log } = data
  const current = value ?? (log && log.status !== 'skipped' ? log.value : 0)
  const skipped = log?.status === 'skipped'

  async function save() {
    const undo = await setDayValue(db, habit, dayKey, current)
    toast(t('toast.logged', { name: habit.name, value: current }), { action: { label: tc('common.undo'), onPress: () => void undo() } })
    onClose()
  }
  async function skip() {
    const undo = await toggleSkip(db, habit, dayKey)
    if (!skipped) toast(t('toast.skipped'), { action: { label: tc('common.undo'), onPress: () => void undo() } })
    onClose()
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('logTitle', { name: habit.name })}
      footer={
        <div className="flex flex-col gap-2">
          {habit.kind !== 'boolean' && (
            <Button size="full" onClick={() => void save()}>
              {tc('common.save')}
            </Button>
          )}
          <Button size="full" variant="secondary" onClick={() => void skip()}>
            {skipped ? t('actions.unskip') : t('actions.skip')}
          </Button>
        </div>
      }
    >
      {habit.kind !== 'boolean' ? (
        <Stepper
          label={habit.kind === 'duration' ? t('fields.minutes') : habit.unit || t('fields.target')}
          value={current}
          onChange={setValue}
          step={habit.kind === 'duration' ? 5 : 1}
          min={0}
          max={habit.kind === 'duration' ? 600 : 999}
          format={(v) => (habit.kind === 'duration' ? `${v} / ${habit.target} ${t('units.minutesShort')}` : `${v} / ${habit.target}`)}
          decrementLabel={tc('common.decrease')}
          incrementLabel={tc('common.increase')}
        />
      ) : (
        <p className="text-callout text-ink-2">{t('dayMode.body')}</p>
      )}
    </Sheet>
  )
}

/** Hard day / sick / rest day for today (PRD X10): halves counted targets and keeps every streak. */
export function DayModeSheet({ open, onClose, props }: ModuleSheetProps) {
  const { t } = useTranslation(NS)
  const { dayKey: today } = useToday()
  const dayKey = isDayKey(props.dayKey) ? props.dayKey : today
  const flags = useLiveQuery(() => getDayFlags(db, dayKey), [dayKey])
  const rows: DayFlag[] = ['hardDay', 'sick', 'restDay']
  return (
    <Sheet open={open} onClose={onClose} title={t('dayMode.title')}>
      <div className="flex flex-col gap-4">
        <p className="text-callout text-ink-2">{t('dayMode.body')}</p>
        <ul className="list-group overflow-hidden rounded-md bg-surface-2">
          {rows.map((f) => (
            <li key={f} className="list-row">
              <label className="list-row-body flex min-h-13 items-center justify-between gap-3 px-4">
                <span className="text-body text-ink">{t(`dayMode.${f}`)}</span>
                <Toggle
                  checked={!!flags?.[f]}
                  onChange={(on) => {
                    void setDayFlag(db, dayKey, f, on).then(() =>
                      toast(on ? t('dayMode.on', { mode: t(`dayMode.${f}`) }) : t('dayMode.off')),
                    )
                  }}
                />
              </label>
            </li>
          ))}
        </ul>
      </div>
    </Sheet>
  )
}

/** Hızlı Ekle "Alışkanlık işaretle": today's habits to tick, with the day mode underneath. */
export function TodayHabitsSheet({ open, onClose }: ModuleSheetProps) {
  const { t } = useTranslation(NS)
  const { dayKey } = useToday()
  const views = useHabits(dayKey)?.filter((v) => v.dueToday)
  return (
    <Sheet open={open} onClose={onClose} title={t('title')} detent="large">
      <div className="flex flex-col gap-4">
        {views && views.length === 0 && <p className="text-callout text-ink-2">{t('widget.none')}</p>}
        <ul className="flex flex-col gap-2">
          {views?.map((v) => (
            <li key={v.habit.id} className={cx('flex items-center gap-3 rounded-md px-3 py-2', FAMILY[v.habit.family].fillBg)}>
              <HabitCheck view={v} dayKey={dayKey} size="m" />
              <span className="flex-1 text-body text-ink">{v.habit.name}</span>
            </li>
          ))}
        </ul>
        <DayModeCard dayKey={dayKey} />
      </div>
    </Sheet>
  )
}
