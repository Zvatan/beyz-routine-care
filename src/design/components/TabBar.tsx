import { Calendar, ChartLine, CircleUser, Plus, Sun, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router'
import { cx } from '../cx'
import { ICON_SIZE, ICON_STROKE } from '../icon'

interface Tab {
  to: string
  labelKey: 'tabs.today' | 'tabs.calendar' | 'tabs.insights' | 'tabs.profile'
  icon: LucideIcon
  end?: boolean
}

const LEFT: Tab[] = [
  { to: '/', labelKey: 'tabs.today', icon: Sun, end: true },
  { to: '/calendar', labelKey: 'tabs.calendar', icon: Calendar },
]
const RIGHT: Tab[] = [
  { to: '/insights', labelKey: 'tabs.insights', icon: ChartLine },
  { to: '/profile', labelKey: 'tabs.profile', icon: CircleUser },
]

/** Tab bar height without the safe area (DESIGN_SYSTEM §4.3). */
export const TAB_BAR_HEIGHT = 49

function TabLink({ tab }: { tab: Tab }) {
  const { t } = useTranslation()
  const Icon = tab.icon
  return (
    <NavLink
      to={tab.to}
      end={tab.end}
      className={({ isActive }) =>
        cx(
          'flex h-12.25 flex-col items-center justify-center gap-0.5 transition-colors duration-fast',
          isActive ? 'text-lavender-ink' : 'text-ink-3',
        )
      }
    >
      {({ isActive }) => (
        <>
          {/* Active tab: same glyph, filled at low opacity — Lucide has no solid variants */}
          <Icon
            aria-hidden
            size={ICON_SIZE.l}
            strokeWidth={isActive ? 2 : ICON_STROKE}
            fill={isActive ? 'currentColor' : 'none'}
            fillOpacity={isActive ? 0.18 : 0}
          />
          <span className="text-tab font-medium">{t(tab.labelKey)}</span>
        </>
      )}
    </NavLink>
  )
}

/** Five slots: two tabs, the raised Quick Add button, two tabs (PRD §5.1). */
export function TabBar({ onQuickAdd }: { onQuickAdd: () => void }) {
  const { t } = useTranslation()
  return (
    <nav aria-label={t('tabs.label')} className="material fixed inset-x-0 bottom-0 z-30 border-t border-hairline pb-safe">
      <div className="mx-auto grid max-w-150 grid-cols-5">
        {LEFT.map((tab) => (
          <TabLink key={tab.to} tab={tab} />
        ))}
        <div className="flex items-start justify-center">
          <button
            type="button"
            onClick={onQuickAdd}
            aria-label={t('tabs.quickAdd')}
            className={cx(
              'flex size-14 -translate-y-2 items-center justify-center rounded-full bg-lavender-ink text-on-accent shadow-fab',
              'transition-transform duration-fast ease-standard active:scale-96',
            )}
          >
            <Plus aria-hidden size={ICON_SIZE.xl} strokeWidth={2.25} />
          </button>
        </div>
        {RIGHT.map((tab) => (
          <TabLink key={tab.to} tab={tab} />
        ))}
      </div>
    </nav>
  )
}
