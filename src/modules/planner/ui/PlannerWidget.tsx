import { useLiveQuery } from 'dexie-react-hooks'
import { CalendarClock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { db } from '../../../core/db/db'
import { getSettings } from '../../../core/db/repo'
import { formatTime } from '../../../core/i18n/format'
import { useModuleLights } from '../../../core/modules/lights'
import { getModule } from '../../../core/modules/registry'
import type { AgendaItem, WidgetProps } from '../../../core/modules/types'
import { addDays } from '../../../core/time'
import { WidgetCard } from '../../../design/components/WidgetCard'
import { cx } from '../../../design/cx'
import { FAMILY } from '../../../design/family'
import { NS } from '../i18n'

/** Bugün widget: what is left of today's plan in time order — routines, timed tasks — from every enabled module. */
export default function PlannerWidget({ size, dayKey }: WidgetProps) {
  const { t } = useTranslation(NS)
  const { lights } = useModuleLights()
  const items = useLiveQuery(async () => {
    const ctx = { db, dayKey, settings: await getSettings(db), now: Date.now() }
    const all: AgendaItem[] = []
    for (const light of lights.values()) if (light.agenda) all.push(...(await light.agenda(ctx, dayKey, addDays(dayKey, 1))))
    const now = Date.now()
    return all
      .filter((i) => i.kind !== 'sleep' && i.start !== undefined && i.end !== undefined && i.end > now && !i.done)
      .sort((a, b) => (a.start ?? 0) - (b.start ?? 0))
  }, [lights, dayKey])
  const shown = items?.slice(0, size === 'L' ? 6 : 3) ?? []

  return (
    <WidgetCard family="neutral" icon={CalendarClock} title={t('title')} to="/calendar?view=day" size={size}>
      <div className="flex flex-1 flex-col gap-1.5">
        {items && !items.length && <p className="text-footnote text-ink-2">{t('empty')}</p>}
        <ul className="flex flex-col gap-1.5">
          {shown.map((item) => {
            const f = item.family ?? getModule(item.moduleId).family
            const fam = FAMILY[f === 'neutral' ? 'rose' : f]
            return (
              <li key={item.id} className={cx('flex items-center gap-2 rounded-sm px-3 py-1.5', fam.fillBg)}>
                <span className="shrink-0 font-rounded text-caption font-semibold text-ink-2 tabular">
                  {item.start !== undefined ? formatTime(item.start) : ''}
                </span>
                <span className="truncate text-subhead text-ink">{item.title}</span>
              </li>
            )
          })}
        </ul>
        {items && items.length > shown.length && (
          <p className="text-footnote text-ink-2">{t('more', { count: items.length - shown.length })}</p>
        )}
        <Link
          to="/calendar?view=day"
          className="mt-auto flex h-10 items-center self-start rounded-full bg-surface-2 px-4 text-subhead font-semibold text-ink"
        >
          {t('open')}
        </Link>
      </div>
    </WidgetCard>
  )
}
