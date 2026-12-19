import { useTranslation } from 'react-i18next'
import { NS } from '../i18n'
import { CycleHistory, CycleStats } from './parts'
import { useCycle } from './useCycle'

/** The cycle section of the Analiz tab (PRD M20): length history and the user's own statistics, with the warning. */
// The period picker does not apply: cycles are counted in cycles, not calendar weeks
export default function CycleInsights() {
  const { t } = useTranslation(NS)
  const data = useCycle()
  if (!data) return null
  return (
    <div className="flex flex-col gap-4">
      <CycleHistory prediction={data.prediction} />
      <CycleStats prediction={data.prediction} />
      <p className="rounded-sm bg-rose-fill px-4 py-3 text-footnote text-rose-ink">{t('warning')}</p>
    </div>
  )
}
