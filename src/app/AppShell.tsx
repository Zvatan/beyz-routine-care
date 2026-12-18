import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { Navigate, Outlet, ScrollRestoration, useLocation, useNavigationType } from 'react-router'
import { db } from '../core/db/db'
import { getMeta, runDailyPurge, setMeta } from '../core/db/repo'
import { isIos, isStandalone, requestPersistenceOnce, shouldShowInstallGate } from '../core/pwa'
import { cx } from '../design/cx'
import { TabBar } from '../design/components/TabBar'
import { ToastHost } from '../design/components/ToastHost'
import { CheckinSheet } from '../features/checkin/CheckinSheet'
import { QuickAddSheet } from '../features/quick-add/QuickAddSheet'
import { ReminderBanner } from '../features/reminders/ReminderBanner'
import { reportError } from './errorReporting'
import { applyThemePreference } from '../design/theme'
import { ModuleLightsProvider } from './ModuleLights'
import { UpdatePrompt } from './UpdatePrompt'

const TAB_ROOTS = new Set(['/', '/calendar', '/insights', '/profile'])

type TransitionKind = 'none' | 'fade' | 'push' | 'pop'

function transitionFor(from: string, to: string, navType: string): TransitionKind {
  if (TAB_ROOTS.has(from) && TAB_ROOTS.has(to)) return 'fade'
  return navType === 'POP' ? 'pop' : 'push'
}

const TRANSITION_CLASS: Record<TransitionKind, string | false> = {
  none: false,
  fade: 'page-fade',
  push: 'page-push',
  pop: 'page-pop',
}

/** Re-keys the page on navigation and picks iOS-style push / pop / cross-fade (DESIGN_SYSTEM §8). */
function TransitionOutlet() {
  const { pathname } = useLocation()
  const navType = useNavigationType()
  const [state, setState] = useState<{ path: string; kind: TransitionKind }>({ path: pathname, kind: 'none' })
  if (state.path !== pathname) setState({ path: pathname, kind: transitionFor(state.path, pathname, navType) })
  return (
    <div key={pathname} className={cx('min-h-dvh', TRANSITION_CLASS[state.kind])}>
      <Outlet />
    </div>
  )
}

/** Dexie settings → localStorage mirror → <html data-theme>. Also covers a theme change from a restored backup. */
function useThemeSync() {
  const theme = useLiveQuery(() => db.settings.get('settings').then((s) => s?.theme ?? 'system'), [])
  useEffect(() => {
    if (theme) applyThemePreference(theme)
  }, [theme])
}

function useStartupTasks() {
  useEffect(() => {
    runDailyPurge(db).catch((e: unknown) => reportError(e, 'purge'))
  }, [])
}

/**
 * Onboarding gate (PRD §6.1, M01): a fresh install in the home-screen app (or a non-iOS browser) starts with
 * onboarding. An install that already has module records (from v0.1.0) counts as onboarded; storage persistence is
 * asked at the end of onboarding instead of at first launch.
 */
function useOnboardingState(): 'pending' | 'done' | undefined {
  const state = useLiveQuery(async () => {
    if (await getMeta(db, 'onboardingCompletedAt')) return 'done' as const
    return (await db.modules.count()) > 0 ? ('existing' as const) : ('pending' as const)
  }, [])
  useEffect(() => {
    if (state !== 'existing') return
    setMeta(db, 'onboardingCompletedAt', Date.now()).catch((e: unknown) => reportError(e, 'onboarding'))
    if (isStandalone()) requestPersistenceOnce(db).catch((e: unknown) => reportError(e, 'persist'))
  }, [state])
  if (state === undefined) return undefined
  return state === 'pending' && (isStandalone() || !isIos()) ? 'pending' : 'done'
}

export function AppShell() {
  const [gated] = useState(() => shouldShowInstallGate())
  const [quickAddOpen, setQuickAddOpen] = useState(false)
  const onboarding = useOnboardingState()
  useThemeSync()
  useStartupTasks()

  if (gated) return <Navigate to="/install" replace />
  if (onboarding === 'pending') return <Navigate to="/welcome" replace />

  return (
    <ModuleLightsProvider>
      <main>
        <TransitionOutlet />
      </main>
      <TabBar onQuickAdd={() => setQuickAddOpen(true)} />
      <QuickAddSheet open={quickAddOpen} onClose={() => setQuickAddOpen(false)} />
      <CheckinSheet />
      <ReminderBanner />
      <ToastHost bottomOffset="calc(var(--tabbar-clearance) + 12px)" />
      <UpdatePrompt />
      <ScrollRestoration />
    </ModuleLightsProvider>
  )
}
