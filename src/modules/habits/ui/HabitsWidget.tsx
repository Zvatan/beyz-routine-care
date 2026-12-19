import { useLiveQuery } from 'dexie-react-hooks'
import { CloudRain, Plus, Repeat } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import { getDayFlags, setDayFlag } from '../../../core/dayflags/dayFlags'
import { openModuleSheet } from '../../../core/modules/lights'
import type { WidgetProps } from '../../../core/modules/types'
import { toast } from '../../../design/components/toast'
import { WidgetCard } from '../../../design/components/WidgetCard'
import { cx } from '../../../design/cx'
import { ICON_SIZE, ICON_STROKE } from '../../../design/icon'
import { NS } from '../i18n'
import { HabitCheck } from './HabitCheck'
import { useHabits } from './useHabits'

/**
 * Bugün widget (PRD M02 catalogue "Alışkanlıklar"): today's habits as ticks in their colours, and the hard-day mode one
 * tap away (PRD M06 "Bugün ekranından tek dokunuşla açılır").
 */
export default function HabitsWidget({ size, dayKey }: WidgetProps) {
  const { t } = useTranslation(NS)
  const views = useHabits(dayKey)?.filter((v) => v.dueToday)
  const flags = useLiveQuery(() => getDayFlags(db, dayKey), [dayKey])
  const hard = !!flags?.hardDay
  const left = views?.filter((v) => v.status !== 'done' && v.status !== 'skipped').length ?? 0
  const shown = views?.slice(0, size === 'L' ? 8 : 4) ?? []

  return (
    <WidgetCard family="sage" icon={Repeat} title={t('title')} to="/m/habits" size={size}>
      <div className="flex flex-1 flex-col gap-2">
        <p className="text-footnote text-ink-2">
          {!views ? '' : views.length === 0 ? t('widget.none') : left ? t('widget.left', { count: left }) : t('widget.allDone')}
        </p>
        {shown.length > 0 ? (
          <ul className={cx('grid gap-2', size === 'L' ? 'grid-cols-4' : 'grid-cols-4')}>
            {shown.map((v) => (
              <li key={v.habit.id} className="flex flex-col items-center gap-1">
                <HabitCheck view={v} dayKey={dayKey} size="m" />
                <span className="w-full truncate text-center text-caption text-ink">{v.habit.name}</span>
              </li>
            ))}
          </ul>
        ) : (
          views && (
            <button
              type="button"
              onClick={() => openModuleSheet('habits', 'edit', {})}
              className="flex h-10 items-center gap-1 self-start rounded-full bg-surface px-4 text-subhead font-semibold text-ink"
            >
              <Plus aria-hidden size={ICON_SIZE.s} strokeWidth={2.5} />
              {t('add')}
            </button>
          )
        )}
        <button
          type="button"
          aria-pressed={hard}
          onClick={() =>
            void setDayFlag(db, dayKey, 'hardDay', !hard).then(() =>
              toast(!hard ? t('dayMode.on', { mode: t('dayMode.hardDay') }) : t('dayMode.off')),
            )
          }
          className={cx(
            'mt-auto flex h-9 items-center gap-1.5 self-start rounded-full px-3.5 text-footnote font-semibold transition-colors duration-base',
            hard ? 'bg-lavender-ink text-on-accent' : 'bg-surface text-lavender-ink',
          )}
        >
          <CloudRain aria-hidden size={ICON_SIZE.s} strokeWidth={ICON_STROKE} />
          {hard ? t('dayMode.active') : t('dayMode.chip')}
        </button>
      </div>
    </WidgetCard>
  )
}
