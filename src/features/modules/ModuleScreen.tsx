import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router'
import { MODULE_IDS, getModule } from '../../core/modules/registry'
import type { ModuleId } from '../../core/modules/types'
import { EmptyState } from '../../design/components/EmptyState'
import { Page } from '../../design/components/Page'
import { MODULE_ICONS } from '../../design/moduleIcons'
import { NotFoundScreen } from '../not-found/NotFoundScreen'

const isModuleId = (v: string | undefined): v is ModuleId => !!v && (MODULE_IDS as readonly string[]).includes(v)

/** `#/m/:moduleId` — placeholder until each module's own lazy routes land in its phase. */
export function ModuleScreen() {
  const { t } = useTranslation()
  const { moduleId } = useParams()
  if (!isModuleId(moduleId)) return <NotFoundScreen />
  const mod = getModule(moduleId)
  return (
    <Page title={t(`modules.names.${moduleId}`)} variant="sub" backLabel={t('modules.title')} backTo="/profile/modules">
      <EmptyState icon={MODULE_ICONS[mod.icon]} family={mod.family} body={t('common.comingInPhase', { phase: mod.phase })} />
    </Page>
  )
}
