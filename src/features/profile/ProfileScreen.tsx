import { Bell, BookOpen, Database, Info, LayoutGrid, SunMoon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ListGroup, ListRow } from '../../design/components/ListGroup'
import { Page } from '../../design/components/Page'

export function ProfileScreen() {
  const { t } = useTranslation()
  return (
    <Page title={t('profile.title')}>
      <ListGroup header={t('profile.sections.app')}>
        <ListRow to="/profile/modules" icon={LayoutGrid} family="lavender" title={t('profile.items.modules')} />
        <ListRow to="/profile/appearance" icon={SunMoon} family="sand" title={t('profile.items.appearance')} />
        <ListRow to="/profile/reminders" icon={Bell} family="sage" title={t('profile.items.reminders')} />
      </ListGroup>
      <ListGroup header={t('profile.sections.data')}>
        <ListRow to="/profile/data" icon={Database} family="sky" title={t('profile.items.data')} />
      </ListGroup>
      <ListGroup header={t('profile.sections.info')}>
        <ListRow to="/profile/sources" icon={BookOpen} family="neutral" title={t('profile.items.sources')} />
        <ListRow to="/profile/about" icon={Info} family="neutral" title={t('profile.items.about')} />
      </ListGroup>
    </Page>
  )
}
