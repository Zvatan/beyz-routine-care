import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { db } from '../../core/db/db'
import { disableWithDependents } from '../../core/modules/dependencies'
import { MODULES } from '../../core/modules/registry'
import { getEnabledModuleIds, setModuleEnabled } from '../../core/modules/repo'
import type { ModuleGroup, ModuleId } from '../../core/modules/types'
import { ConfirmSheet } from '../../design/components/ConfirmSheet'
import { ListGroup, ListRow } from '../../design/components/ListGroup'
import { Page } from '../../design/components/Page'
import { toast } from '../../design/components/toast'
import { Toggle } from '../../design/components/Toggle'
import { MODULE_ICONS } from '../../design/moduleIcons'

const GROUPS: ModuleGroup[] = ['health', 'planning', 'reflection']

/** Profile → Modules: turning a module off hides it; data stays (ARCHITECTURE §5). */
export function ModulesScreen() {
  const { t } = useTranslation()
  const enabled = useLiveQuery(() => getEnabledModuleIds(db), [])
  const [pendingDisable, setPendingDisable] = useState<{ id: ModuleId; also: ModuleId[] } | null>(null)

  const names = (ids: ModuleId[]) => ids.map((id) => t(`modules.names.${id}`)).join(', ')

  async function toggle(id: ModuleId, on: boolean) {
    if (!enabled) return
    if (!on) {
      const { alsoDisabled } = disableWithDependents(enabled, id)
      if (alsoDisabled.length) {
        setPendingDisable({ id, also: alsoDisabled })
        return
      }
    }
    const changed = await setModuleEnabled(db, id, on)
    const extra = changed.filter((m) => m !== id)
    if (on && extra.length) toast(t('modules.alsoEnabled', { names: names(extra) }))
  }

  return (
    <Page title={t('modules.title')} variant="sub" backLabel={t('profile.title')} backTo="/profile">
      <p className="text-callout text-ink-2">{t('modules.intro')}</p>
      {GROUPS.map((group) => (
        <ListGroup key={group} header={t(`modules.groups.${group}`)}>
          {MODULES.filter((m) => m.group === group).map((m) => (
            <ListRow
              key={m.id}
              icon={MODULE_ICONS[m.icon]}
              family={m.family}
              title={t(`modules.names.${m.id}`)}
              subtitle={t('modules.availableInPhase', { phase: m.phase })}
              control={
                <Toggle
                  checked={enabled?.has(m.id) ?? false}
                  disabled={!enabled}
                  onChange={(on) => void toggle(m.id, on)}
                />
              }
            />
          ))}
        </ListGroup>
      ))}

      <ConfirmSheet
        open={!!pendingDisable}
        onClose={() => setPendingDisable(null)}
        title={pendingDisable ? t('modules.disableConfirmTitle', { name: t(`modules.names.${pendingDisable.id}`) }) : ''}
        body={pendingDisable ? t('modules.disableConfirmBody', { names: names(pendingDisable.also) }) : ''}
        confirmLabel={t('modules.disableConfirmAction')}
        onConfirm={async () => {
          if (pendingDisable) await setModuleEnabled(db, pendingDisable.id, false)
          setPendingDisable(null)
        }}
      />
    </Page>
  )
}
