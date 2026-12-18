import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect } from 'react'
import { ToastHost } from '../design/components/ToastHost'
import { db } from '../core/db/db'
import { applyThemePreference } from '../design/theme'
import { Onboarding } from '../features/onboarding/Onboarding'
import { ModuleLightsProvider } from './ModuleLights'
import { UpdatePrompt } from './UpdatePrompt'

/** `#/welcome`: onboarding outside the tab shell, with module lights (setup sections, sheets), toasts and the SW. */
export function OnboardingShell() {
  const theme = useLiveQuery(() => db.settings.get('settings').then((s) => s?.theme ?? 'system'), [])
  useEffect(() => {
    if (theme) applyThemePreference(theme)
  }, [theme])
  return (
    <ModuleLightsProvider>
      <Onboarding />
      <ToastHost bottomOffset="16px" />
      {/* Registers the service worker on the very first launch, so offline works before onboarding ends */}
      <UpdatePrompt />
    </ModuleLightsProvider>
  )
}
