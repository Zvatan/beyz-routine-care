import { ToastHost } from '../design/components/ToastHost'
import { Onboarding } from '../features/onboarding/Onboarding'
import { ModuleLightsProvider } from './ModuleLights'
import { UpdatePrompt } from './UpdatePrompt'

/** `#/welcome`: onboarding outside the tab shell, with module lights (setup sections, sheets), toasts and the SW. */
export function OnboardingShell() {
  return (
    <ModuleLightsProvider>
      <Onboarding />
      <ToastHost bottomOffset="16px" />
      {/* Registers the service worker on the very first launch, so offline works before onboarding ends */}
      <UpdatePrompt />
    </ModuleLightsProvider>
  )
}
