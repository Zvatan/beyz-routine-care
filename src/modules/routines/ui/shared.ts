import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import type { ModuleActionRef, RoutineRecord } from '../../../core/db/types'
import { formatVolume } from '../../../core/i18n/format'
import { useModuleLights } from '../../../core/modules/lights'
import type { DayKey } from '../../../core/time'
import { setStepDone, type ActionResolver } from '../data/repo'
import { NS } from '../i18n'

export { TIME_FAMILY } from '../domain/routines'

/** Module actions a step can be linked to (PRD M05: "1 bardak su" → a water log). Offered only when that module is on. */
export const STEP_LINKS: readonly ModuleActionRef[] = [{ moduleId: 'water', action: 'addLog', payload: { amountMl: 200 } }]

export const linkKey = (ref: ModuleActionRef) => `${ref.moduleId}.${ref.action}`

export function useLinkLabel() {
  const { t } = useTranslation(NS)
  return (ref: ModuleActionRef) =>
    ref.moduleId === 'water' && ref.action === 'addLog'
      ? t('links.water.addLog', { amount: formatVolume(typeof ref.payload.amountMl === 'number' ? ref.payload.amountMl : 200) })
      : linkKey(ref)
}

/** Step links whose module is enabled and offers the action. */
export function useAvailableLinks(): readonly ModuleActionRef[] {
  const { lights } = useModuleLights()
  return STEP_LINKS.filter((l) => !!lights.get(l.moduleId)?.actions?.[l.action])
}

/** Ticks a step, running or reverting its linked module action through the enabled modules (never a direct import). */
export function useStepToggle() {
  const { lights } = useModuleLights()
  const resolve: ActionResolver = (ref) => lights.get(ref.moduleId)?.actions?.[ref.action]
  return (routine: RoutineRecord, stepId: string, dayKey: DayKey, done: boolean) => setStepDone(db, routine, stepId, dayKey, done, resolve)
}
