import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Trash } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import type { CycleDayRecord, PeriodRecord } from '../../../core/db/types'
import { useToday } from '../../../core/hooks/useToday'
import { formatDayLong } from '../../../core/i18n/format'
import type { ModuleSheetProps } from '../../../core/modules/types'
import { dayKeyToDate, isDayKey, type DayKey } from '../../../core/time'
import { Button } from '../../../design/components/Button'
import { ChipGroup } from '../../../design/components/ChipGroup'
import { Field, SelectInput, TextArea, TextInput } from '../../../design/components/Field'
import { SegmentedControl } from '../../../design/components/SegmentedControl'
import { Sheet } from '../../../design/components/Sheet'
import { toast } from '../../../design/components/toast'
import { Toggle } from '../../../design/components/Toggle'
import { ICON_SIZE, ICON_STROKE } from '../../../design/icon'
import { getCycleConfig, getCycleDay, removePeriod, saveCycleConfig, saveCycleDay, savePeriod } from '../data/repo'
import type { Regularity } from '../domain/cycle'
import { NS } from '../i18n'
import { CUSTOM_PREFIX, SYMPTOMS } from '../symptoms'

const FLOWS = ['none', 'spotting', 'light', 'medium', 'heavy'] as const
const DISCHARGES = ['none', 'dry', 'sticky', 'creamy', 'watery', 'eggWhite'] as const
const REGULARITIES: readonly Regularity[] = ['regular', 'somewhat', 'irregular', 'unknown']

/**
 * A day's cycle log (PRD M09 "Kayıtlar"): bleeding intensity, symptoms (fixed list + your own), discharge (optional)
 * and a note. `props.dayKey` picks the day (calendar); today by default.
 */
export function CycleDaySheet({ open, onClose, props }: ModuleSheetProps) {
  const { dayKey: today } = useToday()
  const dayKey = isDayKey(props.dayKey) ? props.dayKey : today
  const row = useLiveQuery(async () => (await getCycleDay(db, dayKey)) ?? null, [dayKey])
  if (row === undefined)
    return (
      <Sheet open={open} onClose={onClose} title={formatDayLong(dayKeyToDate(dayKey))}>
        {null}
      </Sheet>
    )
  return <DayEditor key={dayKey} dayKey={dayKey} row={row ?? undefined} open={open} onClose={onClose} />
}

function DayEditor({ dayKey, row, open, onClose }: { dayKey: DayKey; row?: CycleDayRecord; open: boolean; onClose: () => void }) {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const [flow, setFlow] = useState<(typeof FLOWS)[number]>(row?.flow ?? 'none')
  const [symptoms, setSymptoms] = useState<string[]>(row?.symptoms ?? [])
  const [custom, setCustom] = useState('')
  const [discharge, setDischarge] = useState(row?.discharge ?? 'none')
  const [note, setNote] = useState(row?.note ?? '')
  const customs = symptoms.filter((s) => s.startsWith(CUSTOM_PREFIX))

  async function save() {
    const undo = await saveCycleDay(db, dayKey, {
      flow: flow === 'none' ? undefined : flow,
      symptoms,
      discharge: discharge === 'none' ? undefined : discharge,
      note,
    })
    toast(t('saved'), { action: { label: tc('common.undo'), onPress: () => void undo() } })
    onClose()
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      detent="large"
      title={formatDayLong(dayKeyToDate(dayKey))}
      footer={
        <Button size="full" onClick={() => void save()}>
          {tc('common.save')}
        </Button>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <span className="text-footnote font-semibold text-ink-2">{t('flow')}</span>
          <SegmentedControl
            label={t('flow')}
            value={flow}
            onChange={setFlow}
            options={FLOWS.map((f) => ({ value: f, label: t(`flows.${f}`) }))}
          />
        </div>
        <div className="flex flex-col gap-2">
          <span className="text-footnote font-semibold text-ink-2">{t('symptoms')}</span>
          <ChipGroup
            label={t('symptoms')}
            family="rose"
            options={[
              ...SYMPTOMS.map((s) => ({ value: s as string, label: t(`symptomList.${s}`) })),
              ...customs.map((c) => ({ value: c, label: c.slice(CUSTOM_PREFIX.length) })),
            ]}
            selected={symptoms}
            onChange={setSymptoms}
          />
          <div className="flex gap-2">
            <TextInput
              value={custom}
              maxLength={30}
              aria-label={t('customSymptom')}
              placeholder={t('customPlaceholder')}
              onChange={(e) => setCustom(e.currentTarget.value)}
            />
            <button
              type="button"
              aria-label={t('addCustom')}
              disabled={!custom.trim()}
              onClick={() => {
                const value = `${CUSTOM_PREFIX}${custom.trim()}`
                setSymptoms((s) => (s.includes(value) ? s : [...s, value]))
                setCustom('')
              }}
              className="flex size-11 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink disabled:opacity-40"
            >
              <Plus aria-hidden size={ICON_SIZE.m} strokeWidth={ICON_STROKE} />
            </button>
          </div>
        </div>
        <Field label={`${t('discharge')} (${tc('common.optional').toLocaleLowerCase('tr-TR')})`}>
          {(id) => (
            <SelectInput id={id} value={discharge} onChange={(e) => setDischarge(e.currentTarget.value)}>
              {DISCHARGES.map((d) => (
                <option key={d} value={d}>
                  {t(`discharges.${d}`)}
                </option>
              ))}
            </SelectInput>
          )}
        </Field>
        <Field label={t('note')}>
          {(id) => <TextArea id={id} value={note} maxLength={500} onChange={(e) => setNote(e.currentTarget.value)} />}
        </Field>
      </div>
    </Sheet>
  )
}

/** One period's days (`props.id` edits; `props.startDayKey` starts a new, past one). */
export function PeriodSheet({ open, onClose, props }: ModuleSheetProps) {
  const { t } = useTranslation(NS)
  const id = typeof props.id === 'string' ? props.id : null
  const period = useLiveQuery(async () => (id ? ((await db.periods.get(id)) ?? null) : null), [id])
  if (period === undefined)
    return (
      <Sheet open={open} onClose={onClose} title={t('editPeriod')}>
        {null}
      </Sheet>
    )
  return (
    <PeriodEditor
      key={id ?? 'new'}
      period={period ?? undefined}
      preset={isDayKey(props.startDayKey) ? props.startDayKey : undefined}
      open={open}
      onClose={onClose}
    />
  )
}

function PeriodEditor({ period, preset, open, onClose }: { period?: PeriodRecord; preset?: DayKey; open: boolean; onClose: () => void }) {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const { dayKey: today } = useToday()
  const [start, setStart] = useState<string>(period?.startDayKey ?? preset ?? today)
  const [end, setEnd] = useState<string>(period?.endDayKey ?? '')
  const valid = isDayKey(start) && start <= today && (end === '' || (isDayKey(end) && end >= start && end <= today))

  async function save() {
    if (!valid || !isDayKey(start)) return
    await savePeriod(db, { id: period?.id, startDayKey: start, endDayKey: isDayKey(end) ? end : null, note: period?.note })
    toast(t('saved'))
    onClose()
  }
  async function remove() {
    if (!period) return
    const undo = await removePeriod(db, period.id)
    toast(t('deleted'), { action: { label: tc('common.undo'), onPress: () => void undo() } })
    onClose()
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={period ? t('editPeriod') : t('addPeriod')}
      footer={
        <div className="flex flex-col gap-2">
          <Button size="full" disabled={!valid} onClick={() => void save()}>
            {tc('common.save')}
          </Button>
          {period && (
            <Button size="full" variant="secondary" icon={Trash} onClick={() => void remove()}>
              {tc('common.delete')}
            </Button>
          )}
        </div>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label={t('periodStart')}>
          {(id) => (
            <TextInput
              id={id}
              type="date"
              max={today}
              value={start}
              onChange={(e) => setStart(e.currentTarget.value)}
              className="tabular"
            />
          )}
        </Field>
        <Field label={t('periodEnd')} hint={end ? undefined : t('ongoing')}>
          {(id) => (
            <TextInput
              id={id}
              type="date"
              min={start}
              max={today}
              value={end}
              onChange={(e) => setEnd(e.currentTarget.value)}
              className="tabular"
            />
          )}
        </Field>
      </div>
    </Sheet>
  )
}

/** The averages used until three cycles are logged, regularity and hormonal contraception (PRD M01 step 7). */
export function CycleSettingsSheet({ open, onClose }: ModuleSheetProps) {
  const { t } = useTranslation(NS)
  const config = useLiveQuery(() => getCycleConfig(db), [])
  const [cycle, setCycle] = useState<string | null>(null)
  const [period, setPeriod] = useState<string | null>(null)
  if (!config)
    return (
      <Sheet open={open} onClose={onClose} title={t('settings')}>
        {null}
      </Sheet>
    )
  const commit = (key: 'avgCycleLength' | 'avgPeriodLength', raw: string | null, min: number, max: number) => {
    if (raw === null) return
    const n = Number(raw)
    void saveCycleConfig(db, { [key]: Number.isInteger(n) && n >= min && n <= max ? n : undefined })
  }
  return (
    <Sheet open={open} onClose={onClose} title={t('settings')}>
      <div className="flex flex-col gap-5">
        <p className="text-callout text-ink-2">{t('settingsHint')}</p>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('avgCycleField')}>
            {(id) => (
              <TextInput
                id={id}
                inputMode="numeric"
                maxLength={2}
                value={cycle ?? (config.avgCycleLength ? String(config.avgCycleLength) : '')}
                onChange={(e) => setCycle(e.currentTarget.value.replace(/\D/g, ''))}
                onBlur={() => commit('avgCycleLength', cycle, 15, 90)}
                className="tabular"
              />
            )}
          </Field>
          <Field label={t('avgPeriodField')}>
            {(id) => (
              <TextInput
                id={id}
                inputMode="numeric"
                maxLength={2}
                value={period ?? (config.avgPeriodLength ? String(config.avgPeriodLength) : '')}
                onChange={(e) => setPeriod(e.currentTarget.value.replace(/\D/g, ''))}
                onBlur={() => commit('avgPeriodLength', period, 1, 15)}
                className="tabular"
              />
            )}
          </Field>
        </div>
        <Field label={t('regularity')}>
          {(id) => (
            <SelectInput
              id={id}
              value={config.regularity ?? ''}
              onChange={(e) => void saveCycleConfig(db, { regularity: (e.currentTarget.value || undefined) as Regularity | undefined })}
            >
              <option value="">—</option>
              {REGULARITIES.map((r) => (
                <option key={r} value={r}>
                  {t(`regularities.${r}`)}
                </option>
              ))}
            </SelectInput>
          )}
        </Field>
        <label className="flex items-center justify-between gap-3 rounded-md bg-surface-2 px-4 py-3">
          <span className="text-body text-ink">{t('hormonalField')}</span>
          <Toggle
            checked={config.hormonalContraception === true}
            onChange={(on) => void saveCycleConfig(db, { hormonalContraception: on })}
          />
        </label>
        <p className="rounded-sm bg-rose-fill px-4 py-3 text-subhead text-rose-ink">{t('warning')}</p>
      </div>
    </Sheet>
  )
}
