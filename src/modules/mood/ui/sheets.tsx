import { useLiveQuery } from 'dexie-react-hooks'
import { Trash } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import type { CheckinStepProps, ModuleSheetProps } from '../../../core/modules/types'
import { Button } from '../../../design/components/Button'
import { ChipGroup } from '../../../design/components/ChipGroup'
import { Field, TextArea, TimeField } from '../../../design/components/Field'
import { ScalePicker } from '../../../design/components/ScalePicker'
import { Sheet } from '../../../design/components/Sheet'
import { toast } from '../../../design/components/toast'
import { addMood, removeMood, updateMood, type MoodDraft } from '../data/repo'
import { NS } from '../i18n'
import { CONTEXTS, EMOTIONS, useScaleOptions } from './options'

function MoodForm({ draft, setDraft, details = true }: { draft: MoodDraft; setDraft: (d: MoodDraft) => void; details?: boolean }) {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const options = useScaleOptions()
  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-2">
        <span className="text-footnote font-semibold text-ink-2">{t('mood')}</span>
        <ScalePicker label={t('mood')} options={options.mood} value={draft.mood ?? null} onChange={(mood) => setDraft({ ...draft, mood })} family="sun" />
      </section>
      <section className="flex flex-col gap-2">
        <span className="text-footnote font-semibold text-ink-2">{t('energy')}</span>
        <ScalePicker label={t('energy')} options={options.energy} value={draft.energy ?? null} onChange={(energy) => setDraft({ ...draft, energy })} family="sun" size="compact" />
      </section>
      {details && (
        <>
          <section className="flex flex-col gap-2">
            <span className="text-footnote font-semibold text-ink-2">{t('emotionsTitle')}</span>
            <ChipGroup label={t('emotionsTitle')} options={EMOTIONS.map((v) => ({ value: v, label: t(`emotions.${v}`) }))} selected={draft.emotions} onChange={(emotions) => setDraft({ ...draft, emotions })} family="sun" />
          </section>
          <section className="flex flex-col gap-2">
            <span className="text-footnote font-semibold text-ink-2">{t('contextsTitle')}</span>
            <ChipGroup label={t('contextsTitle')} options={CONTEXTS.map((v) => ({ value: v, label: t(`contexts.${v}`) }))} selected={draft.contexts} onChange={(contexts) => setDraft({ ...draft, contexts })} family="sun" />
          </section>
          <TimeField label={tc('common.time')} value={draft.at ?? 0} onChange={(at) => setDraft({ ...draft, at })} presets={false} />
          <Field label={tc('common.note')}>{(id) => <TextArea id={id} value={draft.note ?? ''} maxLength={500} onChange={(e) => setDraft({ ...draft, note: e.currentTarget.value })} />}</Field>
        </>
      )}
    </div>
  )
}

const empty = (at: number, mood?: number): MoodDraft => ({ mood, emotions: [], contexts: [], at })

export function MoodEntrySheet({ open, onClose, props }: ModuleSheetProps) {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const id = typeof props.id === 'string' ? props.id : undefined
  const existing = useLiveQuery(async () => (id ? ((await db.moodEntries.get(id)) ?? null) : null), [id])
  const [now] = useState(() => (typeof props.at === 'number' ? props.at : Date.now()))
  const [draft, setDraft] = useState<MoodDraft | null>(null)
  if (existing === undefined) return null
  const current =
    draft ??
    (existing
      ? { mood: existing.mood, energy: existing.energy, emotions: existing.emotions, contexts: existing.contexts, note: existing.note, at: existing.at }
      : empty(now, typeof props.mood === 'number' ? props.mood : undefined))
  const valid = current.mood !== undefined || current.energy !== undefined

  async function save() {
    if (id) {
      await updateMood(db, id, current)
      toast(t('saved'))
    } else {
      const { undo } = await addMood(db, current, 'manual')
      toast(t('saved'), { action: { label: tc('common.undo'), onPress: () => void undo() } })
    }
    onClose()
  }
  async function remove() {
    if (!id) return
    const undo = await removeMood(db, id)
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
          <Button size="full" disabled={!valid} onClick={() => void save()}>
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
      <MoodForm draft={current} setDraft={setDraft} />
    </Sheet>
  )
}

/** One question per step; picking a value saves and moves on (PRD §6.2: ≤ 30 s, every step skippable). */
function ScaleStep({ which, title, onNext }: { which: 'mood' | 'energy'; title: string; onNext: () => void }) {
  const { t } = useTranslation(NS)
  const options = useScaleOptions()
  async function pick(value: number) {
    await addMood(db, which === 'mood' ? { mood: value, emotions: [], contexts: [] } : { energy: value, emotions: [], contexts: [] }, 'checkin')
    onNext()
  }
  return (
    <div className="flex flex-col gap-5">
      <h3 className="font-display text-title-2 text-ink">{title}</h3>
      <ScalePicker label={title} options={options[which]} value={null} onChange={(v) => void pick(v)} family="sun" />
      <Button size="full" variant="text" onClick={onNext}>
        {t('checkin.skip')}
      </Button>
    </div>
  )
}

export function MorningEnergyStep({ onNext }: CheckinStepProps) {
  const { t } = useTranslation(NS)
  return <ScaleStep which="energy" title={t('checkin.morningEnergy')} onNext={onNext} />
}

export function MorningMoodStep({ onNext }: CheckinStepProps) {
  const { t } = useTranslation(NS)
  return <ScaleStep which="mood" title={t('checkin.morningMood')} onNext={onNext} />
}

/** Evening: mood and energy together (PRD §6.2). */
export function EveningMoodStep({ onNext }: CheckinStepProps) {
  const { t } = useTranslation(NS)
  const [now] = useState(() => Date.now())
  const [draft, setDraft] = useState<MoodDraft>(() => empty(now))
  async function save() {
    if (draft.mood !== undefined || draft.energy !== undefined) await addMood(db, { ...draft, at: undefined }, 'checkin')
    onNext()
  }
  return (
    <div className="flex flex-col gap-5">
      <h3 className="font-display text-title-2 text-ink">{t('checkin.evening')}</h3>
      <MoodForm draft={draft} setDraft={setDraft} details={false} />
      <div className="flex flex-col gap-2">
        <Button size="full" onClick={() => void save()}>
          {t('checkin.next')}
        </Button>
        <Button size="full" variant="text" onClick={onNext}>
          {t('checkin.skip')}
        </Button>
      </div>
    </div>
  )
}
