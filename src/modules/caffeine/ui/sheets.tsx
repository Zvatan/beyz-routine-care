import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Trash, X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import { formatNumber } from '../../../core/i18n/format'
import type { ModuleSheetProps } from '../../../core/modules/types'
import { Button } from '../../../design/components/Button'
import { Field, TextInput, TimeField } from '../../../design/components/Field'
import { Sheet } from '../../../design/components/Sheet'
import { Stepper } from '../../../design/components/Stepper'
import { toast } from '../../../design/components/toast'
import { cx } from '../../../design/cx'
import { ICON_SIZE, ICON_STROKE } from '../../../design/icon'
import { addCaffeine, listDrinks, removeCaffeine, saveDrinks, updateCaffeine } from '../data/repo'
import { servingMg } from '../domain/caffeine'
import { NS } from '../i18n'
import { refreshDrinkCache } from '../light'

export function LogCaffeineSheet({ open, onClose, props }: ModuleSheetProps) {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const drinks = useLiveQuery(() => listDrinks(db), [])
  const [drinkId, setDrinkId] = useState<string | null>(typeof props.drinkId === 'string' ? props.drinkId : null)
  const [servings, setServings] = useState(1)
  const presetAt = typeof props.at === 'number' ? props.at : null
  const [at, setAt] = useState(() => presetAt ?? Date.now())
  const drink = drinks?.find((d) => d.id === drinkId) ?? drinks?.[0]

  async function save() {
    if (!drink) return
    const r = await addCaffeine(db, drink, { servings, at, source: 'manual' })
    const note = r.notes[0]
    toast(note ? t(`notes.${note}`) : t('added', { name: drink.name, mg: r.mg }), { action: { label: tc('common.undo'), onPress: () => void r.undo() } })
    onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} title={t('add')} detent="large" footer={<Button size="full" disabled={!drink} onClick={() => void save()}>{tc('common.add')}</Button>}>
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap gap-2">
          {drinks?.map((d) => (
            <button
              key={d.id}
              type="button"
              aria-pressed={drink?.id === d.id}
              onClick={() => setDrinkId(d.id)}
              className={cx(
                'flex h-11 items-center rounded-full px-4 text-subhead transition-colors duration-base',
                drink?.id === d.id ? 'bg-sand-fill font-semibold text-sand-ink' : 'bg-surface-2 text-ink-2',
              )}
            >
              {d.name}
            </button>
          ))}
        </div>
        {drink && (
          <Field label={t('servings')} hint={t('mg', { value: servingMg(drink.mgPerServing, servings) })}>
            {() => (
              <Stepper
                label={t('servings')}
                value={servings}
                onChange={setServings}
                step={0.5}
                min={0.5}
                max={6}
                format={(v) => t('servingsValue', { value: formatNumber(v) })}
                decrementLabel={tc('common.decrease')}
                incrementLabel={tc('common.increase')}
              />
            )}
          </Field>
        )}
        <TimeField label={tc('common.time')} value={at} onChange={setAt} presets={presetAt === null} />
      </div>
    </Sheet>
  )
}

export function EditCaffeineSheet({ open, onClose, props }: ModuleSheetProps) {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const id = String(props.id ?? '')
  const log = useLiveQuery(() => db.caffeineLogs.get(id), [id])
  const [mg, setMg] = useState<number | null>(null)
  const [at, setAt] = useState<number | null>(null)

  async function save() {
    await updateCaffeine(db, id, { mg: mg ?? undefined, at: at ?? undefined })
    onClose()
  }
  async function remove() {
    const undo = await removeCaffeine(db, id)
    toast(t('deleted'), { action: { label: tc('common.undo'), onPress: () => void undo() } })
    onClose()
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={log?.name ?? t('editTitle')}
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
      {log && (
        <div className="flex flex-col gap-5">
          <Stepper
            label={t('title')}
            value={mg ?? log.mg}
            onChange={setMg}
            step={5}
            min={0}
            max={600}
            format={(v) => t('mg', { value: v })}
            decrementLabel={tc('common.decrease')}
            incrementLabel={tc('common.increase')}
          />
          <TimeField label={tc('common.time')} value={at ?? log.at} onChange={setAt} presets={false} />
        </div>
      )}
    </Sheet>
  )
}

interface DraftDrink {
  id?: string
  key: string
  name: string
  defaultVolumeMl: number
  mgPerServing: number
  isBuiltIn: boolean
}

export function DrinksSheet({ open, onClose }: ModuleSheetProps) {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const stored = useLiveQuery(() => listDrinks(db), [])
  const [draft, setDraft] = useState<DraftDrink[] | null>(null)
  const rows: DraftDrink[] =
    draft ?? stored?.map((d) => ({ id: d.id, key: d.id, name: d.name, defaultVolumeMl: d.defaultVolumeMl, mgPerServing: d.mgPerServing, isBuiltIn: d.isBuiltIn })) ?? []
  const edit = (key: string, patch: Partial<DraftDrink>) => setDraft(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)))
  const num = (v: string) => Number(v.replace(/\D/g, '')) || 0
  const valid = rows.every((r) => r.name.trim() && r.defaultVolumeMl > 0 && r.mgPerServing >= 0 && r.mgPerServing <= 600)

  async function save() {
    await saveDrinks(db, rows)
    await refreshDrinkCache()
    toast(t('drinksSaved'))
    onClose()
  }

  return (
    <Sheet open={open} onClose={onClose} title={t('drinksTitle')} detent="large" footer={<Button size="full" disabled={!valid} onClick={() => void save()}>{tc('common.save')}</Button>}>
      <div className="flex flex-col gap-3">
        <p className="text-footnote text-ink-2">{t('sourceNote')}</p>
        {rows.map((r) => (
          <div key={r.key} className="flex flex-col gap-2 rounded-md bg-surface-2 p-3">
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <Field label={t('drinkName')}>{(id) => <TextInput id={id} value={r.name} maxLength={30} onChange={(e) => edit(r.key, { name: e.currentTarget.value })} className="bg-surface" />}</Field>
              </div>
              {!r.isBuiltIn && (
                <button type="button" aria-label={tc('common.delete')} onClick={() => setDraft(rows.filter((x) => x.key !== r.key))} className="flex size-11 items-center justify-center rounded-full text-ink-3">
                  <X aria-hidden size={ICON_SIZE.m} strokeWidth={ICON_STROKE} />
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Field label={t('drinkVolume')}>{(id) => <TextInput id={id} inputMode="numeric" value={String(r.defaultVolumeMl)} onChange={(e) => edit(r.key, { defaultVolumeMl: num(e.currentTarget.value) })} className="bg-surface tabular" />}</Field>
              <Field label={t('drinkMg')}>{(id) => <TextInput id={id} inputMode="numeric" value={String(r.mgPerServing)} onChange={(e) => edit(r.key, { mgPerServing: num(e.currentTarget.value) })} className="bg-surface tabular" />}</Field>
            </div>
          </div>
        ))}
        <Button variant="secondary" icon={Plus} onClick={() => setDraft([...rows, { key: crypto.randomUUID(), name: t('drinkNew'), defaultVolumeMl: 200, mgPerServing: 50, isBuiltIn: false }])}>
          {t('drinkAdd')}
        </Button>
      </div>
    </Sheet>
  )
}
