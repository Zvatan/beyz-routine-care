import { Compass } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { EmptyState } from '../../design/components/EmptyState'
import { Page } from '../../design/components/Page'

export function NotFoundScreen() {
  const { t } = useTranslation()
  return (
    <Page title={t('app.shortName')} variant="sub" backLabel={t('tabs.today')} backTo="/">
      <EmptyState icon={Compass} family="neutral" body={t('errors.notFound')} />
    </Page>
  )
}
