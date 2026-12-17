import { ChartLine } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { EmptyState } from '../../design/components/EmptyState'
import { Page } from '../../design/components/Page'

export function InsightsScreen() {
  const { t } = useTranslation()
  return (
    <Page title={t('insights.title')}>
      <div className="rounded-lg bg-surface">
        <EmptyState icon={ChartLine} family="sky" body={t('insights.emptyBody')} />
      </div>
    </Page>
  )
}
