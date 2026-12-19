import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Trash, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import type { Interval, SleepSessionRecord } from '../../../core/db/types'
import { formatDuration } from '../../../core/i18n/format'
import type { CheckinStepProps, ModuleSheetProps } from '../../../core/modules/types'
import { dayKeyToDate, parseClock, toDayKey, type DayKey } from '../../../core/time'
import { Button } from '../../../design/components/Button'
import { ChipGroup } from '../../../design/components/ChipGroup'
import { Field, TextArea, TextInput } from '../../../design/components/Field'
import { ScalePicker } from '../../../design/components/ScalePicker'
import { SegmentedControl } from '../../../design/components/SegmentedControl'
import { Sheet } from '../../../design/components/Sheet'
import { toast } from '../../../design/components/toast'
import { ICON_SIZE, ICON_STROKE } from '../../../design/icon'
import { removeSession, saveSession, type SleepDraft } from '../data/repo'
import { sleepDurationMin, type SleepCheck } from '../domain/sleep'
import { NS } from '../i18n'
import { TAGS, useQualityOptions } from './options'

const pad = (n: number) => String(n).padStart(2, '0')
const clock = (at: number) => `${pad(new Date(at).getHours())}:${pad(new Date(at).getMinutes())}`

/** Clock-time based editor state: night = bed/wake times + wake day; nap = start/end on one day. */
interface Form {
  type: SleepSessionRecord['type']
  day: DayKey
  from: string
  to: string
  awakenings: { key: string; from: string; to: string }[]
  quality: number | null
  tags: string[]
  note: string
}

/** A clock minute on the wake day, or on the day before when it is later than the wake time (evening). */
function onWakeNight(day: DayKey, minutes: number, wakeMinutes: number): number {
  const base = dayKeyToDate(day)
  return new Date(base.getFullYear(), base.getMonth(), base.getDate() - (minutes > wakeMinutes ? 1 : 0), 0, minutes).getTime()
}

function toDraft(form: Form, id?: string): SleepDraft {
  const from = parseClock(form.from)
  const to = parseClock(form.to)
  const base = dayKeyToDate(form.day)
  const sameDay = (m: number) => new Date(base.getFullYear(), base.getMonth(), base.getDate(), 0, m).getTime()
  // Night: bedtime after the wake time belongs to the evening before; a nap stays on its own day
  const start = form.type === 'night' ? onWakeNight(form.day, from, to) : sameDay(from)
  const end = sameDay(to)
  const awakenings: Interval[] = form.awakenings.map((a) => ({
    start: onWakeNight(form.day, parseClock(a.from), to),
    end: onWakeNight(form.day, parseClock(a.to), to),
  }))
  return { id, type: form.type, start, end, awakenings, quality: form.quality ?? undefined, tags: form.tags, note: form.note }
}

function fromSession(s: SleepSessionRecord): Form {
  return {
    type: s.type,
    day: toDayKey(s.end ?? s.start, 0),
    from: clock(s.start),
    to: clock(s.end ?? Date.now()),
    awakenings: s.awakenings.map((a) => ({ key: crypto.randomUUID(), from: clock(a.start), to: clock(a.end) })),
    quality: s.quality ?? null,
    tags: s.tags,
    note: s.note ?? '',
  }
}

/** The form body shared by the sheet and the morning check-in step. */
function SleepForm({ form, setForm, compact = false }: { form: Form; setForm: (f: Form) => void; compact?: boolean }) {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const quality = useQualityOptions()
  const draft = toDraft(form)
  const minutes = sleepDurationMin(draft)
  const time = (label: string, value: string, onChange: (v: string) => void) => (
    <Field label={label}>
      {(id) => <TextInput id={id} type="time" value={value} onChange={(e) => onChange(e.currentTarget.value)} className="tabular" />}
    </Field>
  )

  return (
    <div className="flex flex-col gap-5">
      {!compact && (
        <SegmentedControl
          label={t('type')}
          value={form.type}
          onChange={(type) => setForm({ ...form, type })}
          options={(['night', 'nap'] as const).map((v) => ({ value: v, label: t(`types.${v}`) }))}
        />
      )}
      {!compact && (
        <Field label={t('wakeDay')}>
          {(id) => <TextInput id={id} type="date" value={form.day} onChange={(e) => e.currentTarget.value && setForm({ ...form, day: e.currentTarget.value as DayKey })} />}
        </Field>
      )}
      <div className="grid grid-cols-2 gap-3">
        {time(form.type === 'night' ? t('bedtime') : t('start'), form.from, (from) => setForm({ ...form, from }))}
        {time(form.type === 'night' ? t('wake') : t('end'), form.to, (to) => setForm({ ...form, to }))}
      </div>
      {minutes !== null && minutes > 0 && <p className="text-center font-display text-title-2 text-lavender-ink">{formatDuration(minutes)}</p>}

      {form.type === 'night' && (
        <section className="flex flex-col gap-2">
          <span className="text-footnote font-semibold text-ink-2">{t('awakenings')}</span>
          {form.awakenings.map((a) => (
            <div key={a.key} className="flex items-end gap-2">
              <div className="flex-1">{time(t('start'), a.from, (from) => setForm({ ...form, awakenings: form.awakenings.map((x) => (x.key === a.key ? { ...x, from } : x)) }))}</div>
              <div className="flex-1">{time(t('end'), a.to, (to) => setForm({ ...form, awakenings: form.awakenings.map((x) => (x.key === a.key ? { ...x, to } : x)) }))}</div>
              <button
                type="button"
                aria-label={tc('common.delete')}
                onClick={() => setForm({ ...form, awakenings: form.awakenings.filter((x) => x.key !== a.key) })}
                className="flex size-11 items-center justify-center rounded-full text-ink-3"
              >
                <X aria-hidden size={ICON_SIZE.m} strokeWidth={ICON_STROKE} />
              </button>
            </div>
          ))}
          <Button
            variant="secondary"
            size="chip"
            icon={Plus}
            className="self-start"
            onClick={() => setForm({ ...form, awakenings: [...form.awakenings, { key: crypto.randomUUID(), from: '03:00', to: '03:15' }] })}
          >
            {t('addAwakening')}
          </Button>
        </section>
      )}

      <section className="flex flex-col gap-2">
        <span className="text-footnote font-semibold text-ink-2">{t('quality')}</span>
        <ScalePicker label={t('quality')} options={quality} value={form.quality} onChange={(q) => setForm({ ...form, quality: q })} family="lavender" size="compact" />
      </section>
      {!compact && (
        <>
          <section className="flex flex-col gap-2">
            <span className="text-footnote font-semibold text-ink-2">{t('tags')}</span>
            <ChipGroup label={t('tags')} options={TAGS.map((v) => ({ value: v, label: t(`tagList.${v}`) }))} selected={form.tags} onChange={(tags) => setForm({ ...form, tags })} family="lavender" />
          </section>
          <Field label={tc('common.note')}>{(id) => <TextArea id={id} value={form.note} maxLength={500} onChange={(e) => setForm({ ...form, note: e.currentTarget.value })} />}</Field>
        </>
      )}
    </div>
  )
}

function useSave() {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const [check, setCheck] = useState<SleepCheck | null>(null)
  async function save(draft: SleepDraft, source: 'manual' | 'checkin', confirmed = false): Promise<boolean> {
    const result = await saveSession(db, draft, { source, confirmed })
    if ('check' in result) {
      setCheck(result.check)
      return false
    }
    setCheck(null)
    toast(t('saved'), { action: { label: tc('common.undo'), onPress: () => void result.undo() } })
    return true
  }
  const message = check?.errors[0] ? t(`errors.${check.errors[0]}`) : check?.confirm[0] ? t(`confirm.${check.confirm[0]}`) : null
  const needsConfirm = !!check && !check.errors.length && check.confirm.length > 0
  return { save, message, needsConfirm }
}

function defaultForm(usual: { bedtime: string; wake: string } | undefined, now: number): Form {
  return {
    type: 'night',
    day: toDayKey(now, 0),
    from: usual?.bedtime ?? '23:00',
    to: usual?.wake ?? '07:00',
    awakenings: [],
    quality: null,
    tags: [],
    note: '',
  }
}

export function SleepEntrySheet({ open, onClose, props }: ModuleSheetProps) {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const id = typeof props.id === 'string' ? props.id : undefined
  const data = useLiveQuery(async () => ({ session: id ? await db.sleepSessions.get(id) : undefined, profile: await db.profile.get('profile') }), [id])
  const [form, setForm] = useState<Form | null>(null)
  const [now] = useState(() => (typeof props.at === 'number' ? props.at : Date.now()))
  const { save, message, needsConfirm } = useSave()
  if (!data) return null
  const current = form ?? (data.session ? fromSession(data.session) : defaultForm(data.profile?.usualSleep, now))

  async function submit(confirmed: boolean) {
    if (await save(toDraft(current, id), 'manual', confirmed)) onClose()
  }
  async function remove() {
    if (!id) return
    const undo = await removeSession(db, id)
    toast(t('deleted'), { action: { label: tc('common.undo'), onPress: () => void undo() } })
    onClose()
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={id ? t('editTitle') : t('add')}
      detent="large"
      footer={
        <div className="flex flex-col gap-2">
          {message && (
            <p role="alert" className="text-subhead text-warning">
              {message}
            </p>
          )}
          <Button size="full" onClick={() => void submit(needsConfirm)}>
            {needsConfirm ? t('confirm.saveAnyway') : tc('common.save')}
          </Button>
          {id && (
            <Button size="full" variant="secondary" icon={Trash} onClick={() => void remove()}>
              {tc('common.delete')}
            </Button>
          )}
        </div>
      }
    >
      <SleepForm form={current} setForm={setForm} />
    </Sheet>
  )
}

export function UsualTimesSheet({ open, onClose }: ModuleSheetProps) {
  const { t } = useTranslation(NS)
  const profile = useLiveQuery(() => db.profile.get('profile'), [])
  const [bed, setBed] = useState<string | null>(null)
  const [wake, setWake] = useState<string | null>(null)
  const bedtime = bed ?? profile?.usualSleep?.bedtime ?? '23:00'
  const wakeTime = wake ?? profile?.usualSleep?.wake ?? '07:00'
  const minutes = (parseClock(wakeTime) - parseClock(bedtime) + 1440) % 1440

  async function save() {
    await db.profile.update('profile', { usualSleep: { bedtime, wake: wakeTime } })
    toast(t('goal.saved'))
    onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} title={t('goal.usual')} footer={<Button size="full" onClick={() => void save()}>{t('goal.save')}</Button>}>
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('bedtime')}>{(id) => <TextInput id={id} type="time" value={bedtime} onChange={(e) => setBed(e.currentTarget.value)} />}</Field>
          <Field label={t('wake')}>{(id) => <TextInput id={id} type="time" value={wakeTime} onChange={(e) => setWake(e.currentTarget.value)} />}</Field>
        </div>
        <p className="text-callout text-ink-2">{t('goal.fromUsual', { duration: formatDuration(minutes) })}</p>
        {minutes < 7 * 60 && <p className="rounded-sm bg-lavender-fill px-3 py-2.5 text-subhead text-lavender-ink">{t('goal.recommended')}</p>}
      </div>
    </Sheet>
  )
}

/** Morning check-in step (PRD §6.2): last night, prefilled with the usual times. */
export function SleepCheckinStep({ onNext }: CheckinStepProps) {
  const { t } = useTranslation(NS)
  const profile = useLiveQuery(() => db.profile.get('profile'), [])
  const [now] = useState(() => Date.now())
  const [form, setForm] = useState<Form | null>(null)
  const { save, message, needsConfirm } = useSave()
  if (profile === undefined) return null
  const current = form ?? defaultForm(profile?.usualSleep, now)

  return (
    <div className="flex flex-col gap-5">
      <h3 className="font-display text-title-2 text-ink">{t('checkin.title')}</h3>
      <SleepForm form={current} setForm={setForm} compact />
      {message && (
        <p role="alert" className="text-subhead text-warning">
          {message}
        </p>
      )}
      <div className="flex flex-col gap-2">
        <Button size="full" onClick={() => void save(toDraft(current), 'checkin', needsConfirm).then((ok) => ok && onNext())}>
          {needsConfirm ? t('confirm.saveAnyway') : t('checkin.save')}
        </Button>
        <Button size="full" variant="text" onClick={onNext}>
          {t('checkin.skip')}
        </Button>
      </div>
    </div>
  )
}
