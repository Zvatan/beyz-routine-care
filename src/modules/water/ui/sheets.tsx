import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Trash, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import { isLive } from '../../../core/db/repo'
import { useToday } from '../../../core/hooks/useToday'
import { formatVolume } from '../../../core/i18n/format'
import type { ModuleSheetProps } from '../../../core/modules/types'
import { Button } from '../../../design/components/Button'
import { Field, TextInput, TimeField } from '../../../design/components/Field'
import { Sheet } from '../../../design/components/Sheet'
import { Stepper } from '../../../design/components/Stepper'
import { toast } from '../../../design/components/toast'
import { cx } from '../../../design/cx'
import { ICON_SIZE, ICON_STROKE } from '../../../design/icon'
import { AMOUNT_LIMITS, addWater, goalFor, listContainers, removeWater, saveContainers, setGoal, updateWater } from '../data/repo'
import { NS } from '../i18n'
import { refreshContainerCache } from '../light'

function useT() {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  return { t, tc }
}

function AmountStepper({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const { t, tc } = useT()
  return (
    <Stepper
      label={t('amount')}
      value={value}
      onChange={onChange}
      step={AMOUNT_LIMITS.step}
      min={AMOUNT_LIMITS.min}
      max={AMOUNT_LIMITS.max}
      format={formatVolume}
      decrementLabel={tc('common.decrease')}
      incrementLabel={tc('common.increase')}
    />
  )
}

/** Adds a log; `props.at` (calendar day detail) starts it on another day — PRD M19 acceptance. */
export function AddWaterSheet({ open, onClose, props }: ModuleSheetProps) {
  const { t, tc } = useT()
  const containers = useLiveQuery(() => listContainers(db), [])
  const [amount, setAmount] = useState<number | null>(null)
  const presetAt = typeof props.at === 'number' ? props.at : null
  const [at, setAt] = useState(() => presetAt ?? Date.now())
  const value = amount ?? containers?.find((c) => c.isDefault)?.amountMl ?? 200

  async function save() {
    const { undo } = await addWater(db, value, { at, source: 'manual' })
    toast(t('added', { amount: formatVolume(value) }), { action: { label: tc('common.undo'), onPress: () => void undo() } })
    onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} title={t('add')} footer={<Button size="full" onClick={() => void save()}>{tc('common.add')}</Button>}>
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap gap-2">
          {containers?.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={value === c.amountMl}
              onClick={() => setAmount(c.amountMl)}
              className={cx(
                'flex h-11 items-center gap-1.5 rounded-full px-4 text-subhead transition-colors duration-base',
                value === c.amountMl ? 'bg-sky-fill font-semibold text-sky-ink' : 'bg-surface-2 text-ink-2',
              )}
            >
              {c.name} · {formatVolume(c.amountMl)}
            </button>
          ))}
        </div>
        <AmountStepper value={value} onChange={setAmount} />
        <TimeField label={tc('common.time')} value={at} onChange={setAt} presets={presetAt === null} />
      </div>
    </Sheet>
  )
}

export function EditWaterSheet({ open, onClose, props }: ModuleSheetProps) {
  const { t, tc } = useT()
  const id = String(props.id ?? '')
  const log = useLiveQuery(() => db.waterLogs.get(id), [id])
  const [amount, setAmount] = useState<number | null>(null)
  const [at, setAt] = useState<number | null>(null)

  async function save() {
    await updateWater(db, id, { amountMl: amount ?? undefined, at: at ?? undefined })
    toast(t('updated'))
    onClose()
  }
  async function remove() {
    const undo = await removeWater(db, id)
    toast(t('deleted'), { action: { label: tc('common.undo'), onPress: () => void undo() } })
    onClose()
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('editTitle')}
      footer={
        <div className="flex flex-col gap-2">
          <Button size="full" disabled={!log} onClick={() => void save()}>
            {tc('common.save')}
          </Button>
          <Button size="full" variant="secondary" icon={Trash} disabled={!log} onClick={() => void remove()}>
            {tc('common.delete')}
          </Button>
        </div>
      }
    >
      {log && isLive(log) && (
        <div className="flex flex-col gap-5">
          <AmountStepper value={amount ?? log.amountMl} onChange={setAmount} />
          <TimeField label={tc('common.time')} value={at ?? log.at} onChange={setAt} presets={false} />
        </div>
      )}
    </Sheet>
  )
}

export function GoalSheet({ open, onClose }: ModuleSheetProps) {
  const { t, tc } = useT()
  const { dayKey } = useToday()
  const goal = useLiveQuery(() => goalFor(db, dayKey), [dayKey])
  const [value, setValue] = useState<number | null>(null)
  const current = value ?? goal?.goalMl ?? 1800

  async function save(ml: number) {
    if (!goal) return
    await setGoal(db, ml, goal.suggestion)
    toast(t('goal.saved'))
    onClose()
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('goal.title')}
      detent="large"
      footer={
        <Button size="full" disabled={!goal} onClick={() => void save(current)}>
          {t('goal.save')}
        </Button>
      }
    >
      {goal && (
        <div className="flex flex-col gap-5">
          <section className="flex flex-col gap-2 rounded-md bg-sky-fill p-4">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-headline text-ink">{t('goal.recommended')}</span>
              <span className="font-display text-title-2 text-sky-ink">{formatVolume(goal.suggestion.recommendedMl)}</span>
            </div>
            <ul className="flex flex-col gap-1">
              {goal.suggestion.breakdown.map((part) => (
                <li key={part.kind} className="flex justify-between gap-3 text-subhead text-ink-2">
                  <span>
                    {t(`goal.breakdown.${part.kind}`)} · {t(`goal.sources.${part.sourceId as 'R1' | 'R3'}`)}
                  </span>
                  <span className="font-rounded tabular">{formatVolume(part.ml)}</span>
                </li>
              ))}
            </ul>
            {goal.suggestion.usesMidpoint && <p className="text-footnote text-ink-2">{t('goal.midpoint')}</p>}
            <Button variant="text" size="regular" className="self-start px-0" onClick={() => setValue(goal.suggestion.recommendedMl)}>
              {t('goal.recommended')}: {formatVolume(goal.suggestion.recommendedMl)}
            </Button>
          </section>
          <Field label={t('goal.yours')}>
            {() => (
              <Stepper
                label={t('goal.yours')}
                value={current}
                onChange={setValue}
                step={50}
                min={500}
                max={6000}
                format={formatVolume}
                decrementLabel={tc('common.decrease')}
                incrementLabel={tc('common.increase')}
              />
            )}
          </Field>
          <ul className="flex flex-col gap-2 text-footnote text-ink-2">
            <li>{t('goal.historyNote')}</li>
            <li>{t('goal.heatNote')}</li>
            <li className="font-semibold text-ink">{t('goal.medicalNote')}</li>
          </ul>
        </div>
      )}
    </Sheet>
  )
}

interface DraftContainer {
  id?: string
  key: string
  name: string
  amountMl: number
  isDefault: boolean
}

export function ContainersSheet({ open, onClose }: ModuleSheetProps) {
  const { t, tc } = useT()
  const stored = useLiveQuery(() => listContainers(db), [])
  const [draft, setDraft] = useState<DraftContainer[] | null>(null)
  const rows: DraftContainer[] = draft ?? stored?.map((c) => ({ id: c.id, key: c.id, name: c.name, amountMl: c.amountMl, isDefault: c.isDefault })) ?? []
  const edit = (key: string, patch: Partial<DraftContainer>) =>
    setDraft(rows.map((r) => (r.key === key ? { ...r, ...patch } : patch.isDefault ? { ...r, isDefault: false } : r)))
  const valid = rows.length > 0 && rows.every((r) => r.name.trim() && r.amountMl >= AMOUNT_LIMITS.min && r.amountMl <= AMOUNT_LIMITS.max)

  async function save() {
    const withDefault = rows.some((r) => r.isDefault) ? rows : rows.map((r, i) => ({ ...r, isDefault: i === 0 }))
    await saveContainers(db, withDefault)
    await refreshContainerCache()
    toast(t('containerSaved'))
    onClose()
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t('containersTitle')}
      detent="large"
      footer={
        <Button size="full" disabled={!valid} onClick={() => void save()}>
          {tc('common.save')}
        </Button>
      }
    >
      <div className="flex flex-col gap-3">
        {rows.map((r) => (
          <div key={r.key} className="flex flex-col gap-3 rounded-md bg-surface-2 p-3">
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <Field label={t('containerName')}>
                  {(id) => <TextInput id={id} value={r.name} maxLength={30} onChange={(e) => edit(r.key, { name: e.currentTarget.value })} className="bg-surface" />}
                </Field>
              </div>
              <div className="w-28">
                <Field label={t('containerAmount')}>
                  {(id) => (
                    <TextInput
                      id={id}
                      inputMode="numeric"
                      value={String(r.amountMl)}
                      onChange={(e) => edit(r.key, { amountMl: Number(e.currentTarget.value.replace(/\D/g, '')) || 0 })}
                      className="bg-surface tabular"
                    />
                  )}
                </Field>
              </div>
              <button
                type="button"
                aria-label={tc('common.delete')}
                onClick={() => setDraft(rows.filter((x) => x.key !== r.key))}
                className="flex size-11 items-center justify-center rounded-full text-ink-3"
              >
                <X aria-hidden size={ICON_SIZE.m} strokeWidth={ICON_STROKE} />
              </button>
            </div>
            <label className="flex items-center gap-2 text-subhead text-ink-2">
              <input type="radio" name="default-container" checked={r.isDefault} onChange={() => edit(r.key, { isDefault: true })} className="size-5 accent-accent" />
              {t('containerDefault')}
            </label>
          </div>
        ))}
        <Button
          variant="secondary"
          icon={Plus}
          onClick={() => setDraft([...rows, { key: crypto.randomUUID(), name: t('containerNew'), amountMl: 250, isDefault: false }])}
        >
          {t('containerAdd')}
        </Button>
      </div>
    </Sheet>
  )
}

