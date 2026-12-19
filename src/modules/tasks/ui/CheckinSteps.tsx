import { useLiveQuery } from 'dexie-react-hooks'
import { Check, Plus } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { saveCheckinSteps } from '../../../core/checkin/checkin'
import { db } from '../../../core/db/db'
import type { CheckinStepProps } from '../../../core/modules/types'
import { addDays } from '../../../core/time'
import { Button } from '../../../design/components/Button'
import { Field, TextInput } from '../../../design/components/Field'
import { cx } from '../../../design/cx'
import { ICON_SIZE, ICON_STROKE } from '../../../design/icon'
import { addTask, openTasks } from '../data/repo'
import { todayView } from '../domain/tasks'
import { NS } from '../i18n'

const MAX_PRIORITIES = 3

function StepButtons({ onNext, onSkip }: { onNext: () => void; onSkip: () => void }) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col gap-2">
      <Button size="full" onClick={onNext}>
        {t('checkin.next')}
      </Button>
      <Button size="full" variant="text" onClick={onSkip}>
        {t('checkin.skip')}
      </Button>
    </div>
  )
}

/** Morning check-in "bugünün 3 önceliği" (PRD §6.2): pick up to three of today's tasks, or add one. */
export function PrioritiesStep({ dayKey, checkinId, onNext }: CheckinStepProps) {
  const { t } = useTranslation(NS)
  const tasks = useLiveQuery(async () => {
    const v = todayView(await openTasks(db), dayKey)
    return [...v.overdue, ...v.today]
  }, [dayKey])
  const [chosen, setChosen] = useState<string[]>([])
  const [text, setText] = useState('')

  function toggle(id: string) {
    setChosen((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length < MAX_PRIORITIES ? [...c, id] : c))
  }
  async function add() {
    if (!text.trim()) return
    const { id } = await addTask(db, {
      title: text,
      dueDayKey: dayKey,
      priority: 3,
    })
    setText('')
    setChosen((c) => (c.length < MAX_PRIORITIES ? [...c, id] : c))
  }
  async function next() {
    if (chosen.length) await saveCheckinSteps(db, checkinId, { priorityTaskIds: chosen })
    onNext()
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h3 className="font-display text-title-2 text-ink">{t('checkin.prioritiesTitle')}</h3>
        <p className="text-callout text-ink-2">{t('checkin.prioritiesHint')}</p>
      </div>
      {tasks && tasks.length === 0 && <p className="text-subhead text-ink-2">{t('checkin.prioritiesEmpty')}</p>}
      <ul className="flex flex-col gap-2">
        {tasks?.map((task) => {
          const on = chosen.includes(task.id)
          return (
            <li key={task.id}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => toggle(task.id)}
                className={cx(
                  'flex min-h-12 w-full items-center gap-3 rounded-md px-3 py-2 text-start transition-colors duration-base',
                  on ? 'bg-sun-fill text-ink' : 'bg-surface-2 text-ink-2',
                )}
              >
                <span
                  className={cx(
                    'flex size-6 shrink-0 items-center justify-center rounded-full',
                    on ? 'bg-sun-pop text-on-pop' : 'border-2 border-ink-3',
                  )}
                >
                  {on && <Check aria-hidden size={ICON_SIZE.s} strokeWidth={3} />}
                </span>
                <span className="flex-1 text-body">{task.title}</span>
              </button>
            </li>
          )
        })}
      </ul>
      {chosen.length >= MAX_PRIORITIES && <p className="text-footnote text-ink-3">{t('checkin.maxThree')}</p>}
      <div className="flex gap-2">
        <TextInput
          value={text}
          aria-label={t('checkin.addPriority')}
          placeholder={t('fields.titlePlaceholder')}
          onChange={(e) => setText(e.currentTarget.value)}
        />
        <button
          type="button"
          aria-label={t('checkin.addPriority')}
          onClick={() => void add()}
          className="flex size-11 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink"
        >
          <Plus aria-hidden size={ICON_SIZE.m} strokeWidth={ICON_STROKE} />
        </button>
      </div>
      <StepButtons onNext={() => void next()} onSkip={onNext} />
    </div>
  )
}

/** Evening check-in "yarının tek önceliği" (PRD §6.2): becomes a high-priority task for tomorrow. */
export function TomorrowStep({ dayKey, checkinId, onNext }: CheckinStepProps) {
  const { t } = useTranslation(NS)
  const [text, setText] = useState('')
  async function next() {
    if (text.trim()) {
      const { id } = await addTask(db, {
        title: text,
        dueDayKey: addDays(dayKey, 1),
        priority: 3,
      })
      await saveCheckinSteps(db, checkinId, { tomorrowTaskId: id })
    }
    onNext()
  }
  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault()
        void next()
      }}
    >
      <h3 className="font-display text-title-2 text-ink">{t('checkin.tomorrowTitle')}</h3>
      <Field label={t('checkin.tomorrowTitle')} hint={t('checkin.tomorrowHint')}>
        {(id) => (
          <TextInput
            id={id}
            value={text}
            maxLength={200}
            placeholder={t('checkin.tomorrowPlaceholder')}
            enterKeyHint="next"
            onChange={(e) => setText(e.currentTarget.value)}
          />
        )}
      </Field>
      <StepButtons onNext={() => void next()} onSkip={onNext} />
    </form>
  )
}
