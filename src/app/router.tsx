import { createHashRouter, type RouteObject } from 'react-router'
import { TodayScreen } from '../features/today/TodayScreen'
import { AppShell } from './AppShell'
import { BootFallback, RouteError } from './ErrorBoundary'

/**
 * Hash routing (ADR-02): GitHub Pages has no SPA fallback, and standalone mode has no address bar.
 * Today is in the first bundle; every other screen is a lazy chunk.
 */
export const routes: RouteObject[] = [
  {
    path: '/',
    Component: AppShell,
    ErrorBoundary: RouteError,
    HydrateFallback: BootFallback,
    children: [
      {
        ErrorBoundary: RouteError,
        children: [
          { index: true, Component: TodayScreen },
          { path: 'calendar', lazy: () => import('../features/calendar/CalendarScreen').then((m) => ({ Component: m.CalendarScreen })) },
          { path: 'insights', lazy: () => import('../features/insights/InsightsScreen').then((m) => ({ Component: m.InsightsScreen })) },
          {
            path: 'profile',
            children: [
              { index: true, lazy: () => import('../features/profile/ProfileScreen').then((m) => ({ Component: m.ProfileScreen })) },
              { path: 'me', lazy: () => import('../features/profile/ProfileEditScreen').then((m) => ({ Component: m.ProfileEditScreen })) },
              { path: 'modules', lazy: () => import('../features/profile/ModulesScreen').then((m) => ({ Component: m.ModulesScreen })) },
              { path: 'reminders', lazy: () => import('../features/profile/RemindersScreen').then((m) => ({ Component: m.RemindersScreen })) },
              { path: 'data', lazy: () => import('../features/profile/DataScreen').then((m) => ({ Component: m.DataScreen })) },
              { path: 'sources', lazy: () => import('../features/profile/SourcesScreen').then((m) => ({ Component: m.SourcesScreen })) },
              { path: 'about', lazy: () => import('../features/profile/AboutScreen').then((m) => ({ Component: m.AboutScreen })) },
            ],
          },
          // Module screens (lazy; ARCHITECTURE §5). Modules of later phases fall through to the placeholder below.
          { path: 'm/water/*', lazy: () => import('../modules/water/routes').then((m) => ({ Component: m.Screen })) },
          { path: 'm/sleep/*', lazy: () => import('../modules/sleep/routes').then((m) => ({ Component: m.Screen })) },
          { path: 'm/mood/*', lazy: () => import('../modules/mood/routes').then((m) => ({ Component: m.Screen })) },
          { path: 'm/caffeine/*', lazy: () => import('../modules/caffeine/routes').then((m) => ({ Component: m.Screen })) },
          { path: 'm/cycle/*', lazy: () => import('../modules/cycle/routes').then((m) => ({ Component: m.Screen })) },
          { path: 'm/tasks/*', lazy: () => import('../modules/tasks/routes').then((m) => ({ Component: m.Screen })) },
          { path: 'm/planner/*', lazy: () => import('../modules/planner/routes').then((m) => ({ Component: m.Screen })) },
          { path: 'm/routines/*', lazy: () => import('../modules/routines/routes').then((m) => ({ Component: m.Screen })) },
          { path: 'm/habits/*', lazy: () => import('../modules/habits/routes').then((m) => ({ Component: m.Screen })) },
          { path: 'm/:moduleId/*', lazy: () => import('../features/modules/ModuleScreen').then((m) => ({ Component: m.ModuleScreen })) },
          // Development-only component gallery; dead code (and no chunk) in production builds
          ...(import.meta.env.DEV
            ? [{ path: 'dev', lazy: () => import('../features/dev-gallery/DevGallery').then((m) => ({ Component: m.DevGallery })) }]
            : []),
          { path: '*', lazy: () => import('../features/not-found/NotFoundScreen').then((m) => ({ Component: m.NotFoundScreen })) },
        ],
      },
    ],
  },
  {
    path: '/welcome',
    ErrorBoundary: RouteError,
    HydrateFallback: BootFallback,
    lazy: () => import('./OnboardingShell').then((m) => ({ Component: m.OnboardingShell })),
  },
  {
    path: '/install',
    ErrorBoundary: RouteError,
    HydrateFallback: BootFallback,
    lazy: () => import('../features/install-guide/InstallGuide').then((m) => ({ Component: m.InstallGuide })),
  },
]

export function createAppRouter() {
  return createHashRouter(routes)
}
