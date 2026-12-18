import { useLiveQuery } from 'dexie-react-hooks'
import { GlassWater, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import { formatVolume } from '../../../core/i18n/format'
import type { WidgetProps } from '../../../core/modules/types'
import { toast } from '../../../design/components/toast'
import { WidgetCard } from '../../../design/components/WidgetCard'
import { ICON_SIZE } from '../../../design/icon'
import { addWater, dayLogs, goalFor, listContainers } from '../data/repo'
import { NS } from '../i18n'

/** Bugün widget (PRD M07): total against the day's goal and one-tap adding (M also shows every container). */
export default function WaterWidget({ size, dayKey }: WidgetProps) {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const data = useLiveQuery(async () => {
    const [logs, goal, containers] = await Promise.all([dayLogs(db, dayKey), goalFor(db, dayKey), listContainers(db)])
    return { ml: logs.reduce((s, l) => s + l.amountMl, 0), goalMl: goal.goalMl, containers }
  }, [dayKey])
  const ml = data?.ml ?? 0
  const goalMl = data?.goalMl ?? 0
  const share = goalMl ? Math.min(1, ml / goalMl) : 0
  const buttons = size === 'S' ? (data?.containers.filter((c) => c.isDefault).slice(0, 1) ?? []) : (data?.containers.slice(0, 3) ?? [])

  async function add(amount: number, containerId: string) {
    const { undo } = await addWater(db, amount, { source: 'widget', containerId })
    toast(t('added', { amount: formatVolume(amount) }), { action: { label: tc('common.undo'), onPress: () => void undo() } })
  }

  return (
    <WidgetCard family="sky" icon={GlassWater} title={t('title')} to="/m/water" size={size}>
      <div className="flex flex-1 flex-col justify-between gap-2">
        <p className="flex items-baseline gap-1.5">
          <span className="font-display text-num-display-m text-ink">{formatVolume(ml)}</span>
          <span className="text-footnote text-ink-2">{t('ofGoal', { goal: formatVolume(goalMl) })}</span>
        </p>
        <div
          role="progressbar"
          aria-label={t('title')}
          aria-valuemin={0}
          aria-valuemax={goalMl}
          aria-valuenow={ml}
          aria-valuetext={`${formatVolume(ml)} ${t('ofGoal', { goal: formatVolume(goalMl) })}`}
          className="h-2 overflow-hidden rounded-full bg-surface"
        >
          <div className="h-full rounded-full bg-sky-ink transition-[width] duration-slow ease-standard" style={{ width: `${share * 100}%` }} />
        </div>
        <div className="flex gap-2">
          {buttons.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => void add(c.amountMl, c.id)}
              className="flex h-10 flex-1 items-center justify-center gap-1 rounded-full bg-surface text-subhead font-semibold text-sky-ink transition-transform duration-base ease-spring active:scale-95"
            >
              <Plus aria-hidden size={ICON_SIZE.s} strokeWidth={2.5} />
              {formatVolume(c.amountMl)}
            </button>
          ))}
        </div>
      </div>
    </WidgetCard>
  )
}
