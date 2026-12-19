import { useTranslation } from 'react-i18next'
import type { CheckinStepProps } from '../../../core/modules/types'
import { Button } from '../../../design/components/Button'
import { NS } from '../i18n'
import { HabitCheck } from './HabitCheck'
import { useHabits } from './useHabits'

/** Evening check-in "işaretlenmemiş alışkanlıklar" (PRD §6.2): tick what got done; nothing is marked as failed. */
export default function UncheckedHabitsStep({ dayKey, onNext }: CheckinStepProps) {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const open = useHabits(dayKey)?.filter((v) => v.dueToday && !v.linked && v.status !== 'skipped')
  const pending = open?.filter((v) => v.status !== 'done') ?? []
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h3 className="font-display text-title-2 text-ink">{t('checkin.title')}</h3>
        <p className="text-callout text-ink-2">{open && !pending.length ? t('checkin.allDone') : t('checkin.hint')}</p>
      </div>
      <ul className="flex flex-col gap-2">
        {open?.map((v) => (
          <li key={v.habit.id} className="flex items-center gap-3 rounded-md bg-surface-2 px-3 py-2">
            <HabitCheck view={v} dayKey={dayKey} size="m" />
            <span className="flex-1 text-body text-ink">{v.habit.name}</span>
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-2">
        <Button size="full" onClick={onNext}>
          {tc('checkin.next')}
        </Button>
      </div>
    </div>
  )
}
