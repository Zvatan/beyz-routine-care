import { useLiveQuery } from 'dexie-react-hooks'
import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import { useToday } from '../../../core/hooks/useToday'
import { formatVolume } from '../../../core/i18n/format'
import { openModuleSheet } from '../../../core/modules/lights'
import { Button } from '../../../design/components/Button'
import { goalFor } from '../data/repo'
import { NS } from '../i18n'

/** Onboarding: the suggested daily goal with its breakdown and sources (PRD M01 step 8), editable. */
export default function WaterSetup() {
  const { t } = useTranslation(NS)
  const { dayKey } = useToday()
  const goal = useLiveQuery(() => goalFor(db, dayKey), [dayKey])
  if (!goal) return null
  return (
    <section aria-label={t('setup.title')} className="flex flex-col gap-3 rounded-md bg-sky-fill p-4">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-headline text-ink">{t('setup.title')}</span>
        <span className="font-display text-title-2 text-sky-ink">{formatVolume(goal.goalMl)}</span>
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
      <p className="text-footnote text-ink-2">{t('setup.note')}</p>
      <Button variant="secondary" className="self-start" onClick={() => openModuleSheet('water', 'goal')}>
        {t('setup.change')}
      </Button>
    </section>
  )
}
