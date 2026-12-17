import { BookOpen } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { EmptyState } from '../../design/components/EmptyState'
import { Page } from '../../design/components/Page'

/** The R1–R21 list arrives with the first calculations in Phase 1 (F1-18). */
export function SourcesScreen() {
  const { t } = useTranslation()
  return (
    <Page title={t('sources.title')} variant="sub" backLabel={t('profile.title')} backTo="/profile">
      <EmptyState icon={BookOpen} family="neutral" body={t('sources.intro')} />
    </Page>
  )
}
