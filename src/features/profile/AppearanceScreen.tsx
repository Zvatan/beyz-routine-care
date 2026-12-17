import { useLiveQuery } from 'dexie-react-hooks'
import { useTranslation } from 'react-i18next'
import { db } from '../../core/db/db'
import { updateSettings } from '../../core/db/repo'
import type { ThemePreference } from '../../core/db/types'
import { ListGroup } from '../../design/components/ListGroup'
import { Page } from '../../design/components/Page'
import { SegmentedControl } from '../../design/components/SegmentedControl'
import { applyThemePreference } from '../../design/theme'

const THEMES: ThemePreference[] = ['system', 'light', 'dark']

export function AppearanceScreen() {
  const { t } = useTranslation()
  const theme = useLiveQuery(() => db.settings.get('settings').then((s) => s?.theme ?? 'system'), [])

  async function choose(next: ThemePreference) {
    applyThemePreference(next) // instant feedback; Dexie stays the source of truth
    await updateSettings(db, { theme: next })
  }

  return (
    <Page title={t('appearance.title')} variant="sub" backLabel={t('profile.title')} backTo="/profile">
      <ListGroup header={t('appearance.theme')} footer={t('appearance.textSizeNote')}>
        <li className="p-3">
          <SegmentedControl
            label={t('appearance.theme')}
            value={theme ?? 'system'}
            onChange={(v) => void choose(v)}
            options={THEMES.map((value) => ({ value, label: t(`appearance.themes.${value}`) }))}
          />
        </li>
      </ListGroup>
    </Page>
  )
}
