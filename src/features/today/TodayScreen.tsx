import { LayoutGrid, Sun } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { formatDayLong } from '../../core/i18n/format'
import { Button } from '../../design/components/Button'
import { EmptyState } from '../../design/components/EmptyState'
import { Page } from '../../design/components/Page'

/** Phase 0 placeholder: the dial, widgets and check-in arrive in Phase 1 (F1-10, F1-11). */
export function TodayScreen() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [today] = useState(() => new Date())
  return (
    <Page title={t('today.title')} subtitle={formatDayLong(today)}>
      <div className="rounded-lg bg-surface">
        <EmptyState
          icon={Sun}
          family="lavender"
          title={t('today.emptyTitle')}
          body={t('today.emptyBody')}
          action={
            <Button variant="secondary" icon={LayoutGrid} onClick={() => navigate('/profile/modules')}>
              {t('today.openModules')}
            </Button>
          }
        />
      </div>
    </Page>
  )
}
