import { Bell } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { EmptyState } from '../../design/components/EmptyState'
import { Page } from '../../design/components/Page'

/** Honest UI (PRD §10): no notifications while the app is closed, and the screen says so. */
export function RemindersScreen() {
  const { t } = useTranslation()
  return (
    <Page title={t('reminders.title')} variant="sub" backLabel={t('profile.title')} backTo="/profile">
      <p className="rounded-md bg-sage-fill px-4 py-3 text-subhead text-sage-ink">{t('reminders.honestNote')}</p>
      <EmptyState icon={Bell} family="sage" body={t('reminders.comingSoon')} />
    </Page>
  )
}
