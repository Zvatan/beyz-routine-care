import { Calendar, ChartLine, CircleUser, Plus, Sun, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router'
import { cx } from '../cx'
import { ICON_SIZE } from '../icon'
import { Bloom } from './Bloom'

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

function TabLink({ tab }: { tab: Tab }) {
  const { t } = useTranslation()
  const Icon = tab.icon
  return (
    <NavLink
      to={tab.to}
      end={tab.end}
      className={({ isActive }) =>
        cx(
          'mx-0.5 flex h-13 flex-col items-center justify-center gap-0.5 rounded-full transition-colors duration-fast',
          isActive ? 'bg-accent-fill text-accent' : 'text-ink-3 active:text-ink-2',
        )
      }
    >
      {({ isActive }) => (
        <>
          {/* Active tab: same glyph, filled at low opacity — Lucide has no solid variants */}
          <Icon
            aria-hidden
            size={ICON_SIZE.l}
            strokeWidth={isActive ? 2.25 : 2}
            fill={isActive ? 'currentColor' : 'none'}
            fillOpacity={isActive ? 0.18 : 0}
          />
          <span className="text-tab">{t(tab.labelKey)}</span>
        </>
      )}
    </NavLink>
  )
}

/**
 * Floating capsule (DESIGN_SYSTEM §4.3, §7): two tabs, the Quick Add flower, two tabs (PRD §5.1).
 * Its height and gap are tokens (--tabbar-*), so pages and toasts keep clear of it.
 */
export function TabBar({ onQuickAdd }: { onQuickAdd: () => void }) {
  const { t } = useTranslation()
  return (
    <nav aria-label={t('tabs.label')} className="pointer-events-none fixed inset-x-0 bottom-0 z-30 px-3 pb-tabbar-gap">
      <div className="pointer-events-auto mx-auto grid h-16 max-w-110 grid-cols-5 items-center rounded-full border border-hairline px-1 shadow-bar material-bar">
        {LEFT.map((tab) => (
          <TabLink key={tab.to} tab={tab} />
        ))}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onQuickAdd}
            aria-label={t('tabs.quickAdd')}
            className="group flex size-14 items-center justify-center rounded-full drop-fab"
          >
            <Bloom className="size-14" fillClass="fill-accent" shapeClassName="bloom-spin">
              <Plus aria-hidden size={ICON_SIZE.xl} strokeWidth={2.5} className="text-on-accent" />
            </Bloom>
          </button>
        </div>
        {RIGHT.map((tab) => (
          <TabLink key={tab.to} tab={tab} />
        ))}
      </div>
    </nav>
  )
}
