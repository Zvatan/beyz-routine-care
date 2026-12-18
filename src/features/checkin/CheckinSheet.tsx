import { Check } from 'lucide-react'
import { Suspense, useEffect, useMemo, useState, type ComponentType } from 'react'
import { useTranslation } from 'react-i18next'
import { completeCheckin, passStep, resumeIndex, saveCheckinSteps, startCheckin, type CheckinKind } from '../../core/checkin/checkin'
import { db } from '../../core/db/db'
import { useToday } from '../../core/hooks/useToday'
import { useModuleLights } from '../../core/modules/lights'
import type { CheckinStepProps } from '../../core/modules/types'
import { Bloom } from '../../design/components/Bloom'
import { Button } from '../../design/components/Button'
import { Field, TextInput } from '../../design/components/Field'
import { Sheet } from '../../design/components/Sheet'
import { Skeleton } from '../../design/components/Skeleton'
import { cx } from '../../design/cx'
import { ICON_SIZE } from '../../design/icon'
import { useCheckinSheet } from './store'

/** A one-line note saved on the check-in record itself (PRD §6.2: intention in the morning, gratitude in the evening). */
function NoteStep({ checkinId, onNext, field }: CheckinStepProps & { field: 'intention' | 'gratitude' }) {
  const { t } = useTranslation()
  const [value, setValue] = useState('')
  async function save() {
    if (value.trim()) await saveCheckinSteps(db, checkinId, { [field]: value.trim().slice(0, 200) })
    onNext()
  }
  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault()
        void save()
      }}
    >
      <h3 className="font-display text-title-2 text-ink">{t(`checkin.${field}`)}</h3>
      <Field label={t(`checkin.${field}`)} hint={t(`checkin.${field}Hint`)}>
        {(id) => <TextInput id={id} value={value} maxLength={200} enterKeyHint="next" onChange={(e) => setValue(e.currentTarget.value)} />}
      </Field>
      <div className="flex flex-col gap-2">
        <Button type="submit" size="full">
          {t('checkin.next')}
        </Button>
        <Button size="full" variant="text" onClick={onNext}>
          {t('checkin.skip')}
        </Button>
      </div>
    </form>
  )
}

const IntentionStep = (p: CheckinStepProps) => <NoteStep {...p} field="intention" />
const GratitudeStep = (p: CheckinStepProps) => <NoteStep {...p} field="gratitude" />

interface FlowStep {
  id: string
  order: number
  component: ComponentType<CheckinStepProps>
}

/** Module steps of the enabled modules plus the core note step, in PRD §6.2 order. */
function useSteps(kind: CheckinKind): FlowStep[] {
  const { lights } = useModuleLights()
  return useMemo(() => {
    const fromModules = [...lights.values()].flatMap((l) => (l.checkinSteps ?? []).filter((s) => s.kind === kind))
    const core: FlowStep = kind === 'morning' ? { id: 'core.intention', order: 40, component: IntentionStep } : { id: 'core.gratitude', order: 30, component: GratitudeStep }
    return [...fromModules, core].sort((a, b) => a.order - b.order)
  }, [lights, kind])
}

function Flow({ kind, onClose }: { kind: CheckinKind; onClose: () => void }) {
  const { t } = useTranslation()
  const { dayKey } = useToday()
  const steps = useSteps(kind)
  const [record, setRecord] = useState<{ id: string; index: number | null } | null>(null)
  // Steps can arrive after the sheet opens (module lights load lazily): re-read the stored progress then
  const stepKey = steps.map((s) => s.id).join(',')

  useEffect(() => {
    let alive = true
    void startCheckin(db, kind, dayKey).then((r) => {
      if (alive) setRecord({ id: r.id, index: r.completedAt ? null : resumeIndex(stepKey.split(','), r.passedSteps) })
    })
    return () => {
      alive = false
    }
  }, [kind, dayKey, stepKey])

  if (!record) return <Skeleton />

  async function next() {
    if (!record || record.index === null) return
    const step = steps[record.index]
    if (step) await passStep(db, record.id, step.id)
    const index = record.index + 1 < steps.length ? record.index + 1 : null
    if (index === null) await completeCheckin(db, record.id)
    setRecord({ ...record, index })
  }

  if (record.index === null) {
    return (
      <div className="flex flex-col items-center gap-4 py-6 text-center">
        <Bloom className="size-20" fillClass="fill-sage-pop">
          <Check aria-hidden size={ICON_SIZE.xl} strokeWidth={2.75} className="text-on-pop" />
        </Bloom>
        <h3 className="font-display text-title-2 text-ink">{t('checkin.doneTitle')}</h3>
        <p className="text-callout text-ink-2">{t('checkin.doneBody')}</p>
        <Button size="full" onClick={onClose}>
          {t('checkin.close')}
        </Button>
      </div>
    )
  }

  const index = record.index
  const step = steps[index]
  if (!step) return null
  const Step = step.component
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-1.5" role="img" aria-label={t('checkin.progress', { current: index + 1, total: steps.length })}>
        {steps.map((s, i) => (
          <span key={s.id} className={cx('h-1.5 flex-1 rounded-full', i <= index ? 'bg-accent' : 'bg-surface-2')} />
        ))}
      </div>
      <Suspense fallback={<Skeleton />}>
        <Step key={step.id} kind={kind} dayKey={dayKey} checkinId={record.id} onNext={() => void next()} />
      </Suspense>
    </div>
  )
}

/** Sabah / akşam check-in (PRD X01): one question per screen, every step skippable, left halfway → resumes. */
export function CheckinSheet() {
  const { t } = useTranslation()
  const kind = useCheckinSheet((s) => s.kind)
  const open = useCheckinSheet((s) => s.open)
  const seq = useCheckinSheet((s) => s.seq)
  const close = useCheckinSheet((s) => s.close)
  if (!kind) return null
  return (
    <Sheet open={open} onClose={close} title={t(`checkin.${kind}`)} detent="large">
      <Flow key={seq} kind={kind} onClose={close} />
    </Sheet>
  )
}
