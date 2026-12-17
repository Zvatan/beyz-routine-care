import { Calendar } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { EmptyState } from '../../design/components/EmptyState'
import { Page } from '../../design/components/Page'

export function CalendarScreen() {
  const { t } = useTranslation()
  return (
    <Page title={t('calendar.title')}>
      <div className="rounded-lg bg-surface">
        <EmptyState icon={Calendar} family="neutral" body={t('calendar.emptyBody')} />
      </div>
    </Page>
  )
}
