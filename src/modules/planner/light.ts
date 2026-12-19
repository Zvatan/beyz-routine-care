import { lazy } from 'react'
import type { ModuleLight } from '../../core/modules/types'
import { tw as t } from './i18n'

/**
 * Planner (PRD M03). Its views live in the calendar (week and day, with dragging and the unscheduled tray, which turn on
 * with this module); on Today it adds the "Bugünün planı" card.
 */
export const light: ModuleLight = {
  widgets: [{ type: 'planner.today', sizes: ['M', 'L'], defaultSize: 'M', component: lazy(() => import('./ui/PlannerWidget')) }],
  quickActions: [
    {
      id: 'planner.day',
      label: () => t('quick'),
      run: async () => {
        window.location.hash = '#/calendar?view=day'
      },
    },
  ],
}
