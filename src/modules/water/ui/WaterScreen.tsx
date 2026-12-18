import { useLiveQuery } from 'dexie-react-hooks'
import { GlassWater, Plus, Target } from 'lucide-react'
import { Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import { updateSettings } from '../../../core/db/repo'
import { useToday } from '../../../core/hooks/useToday'
import { formatTime, formatVolume } from '../../../core/i18n/format'
import { openModuleSheet } from '../../../core/modules/lights'
import { ListGroup, ListRow } from '../../../design/components/ListGroup'
import { Page } from '../../../design/components/Page'
import { SectionTitle } from '../../../design/components/SectionTitle'
import { SegmentedControl } from '../../../design/components/SegmentedControl'
import { toast } from '../../../design/components/toast'
import { WaterVessel } from '../../../design/components/WaterVessel'
import { cx } from '../../../design/cx'
import { ICON_SIZE } from '../../../design/icon'
import { addWater, dayLogs, goalFor, listContainers } from '../data/repo'
import { NS } from '../i18n'
import WaterWeek from './WaterWeek'

const INTERVALS = ['off', '60', '90', '120'] as const

/** Module screen (PRD §5.1 order): summary → today's logs → chart → settings. */
export function WaterScreen() {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const { dayKey, settings } = useToday()
  const data = useLiveQuery(async () => {
    const [logs, goal, containers] = await Promise.all([dayLogs(db, dayKey), goalFor(db, dayKey), listContainers(db)])
    return { logs, goal, containers, ml: logs.reduce((s, l) => s + l.amountMl, 0) }
  }, [dayKey])
  const ml = data?.ml ?? 0
  const goalMl = data?.goal.goalMl ?? 0
  const left = Math.max(0, goalMl - ml)
  const interval = settings.water.reminderIntervalMin ? (String(settings.water.reminderIntervalMin) as (typeof INTERVALS)[number]) : 'off'

  async function add(amount: number, containerId: string) {
    const { undo } = await addWater(db, amount, { source: 'manual', containerId })
    toast(t('added', { amount: formatVolume(amount) }), { action: { label: tc('common.undo'), onPress: () => void undo() } })
  }

  return (
    <Page title={t('title')} variant="sub" backLabel={tc('tabs.today')} backTo="/">
      <section className="flex flex-col items-center gap-4 rounded-lg bg-sky-fill px-4 pt-5 pb-4">
        <WaterVessel id="water-screen" level={goalMl ? ml / goalMl : 0} className="w-44" trackClass="fill-surface">
          {(over) => (
            <>
              <span className={cx('font-display text-num-display-l', over ? 'text-surface' : 'text-ink')}>{formatVolume(ml)}</span>
              <span className="rounded-full bg-surface px-2.5 py-0.5 text-footnote font-semibold text-sky-ink">{t('ofGoal', { goal: formatVolume(goalMl) })}</span>
            </>
          )}
        </WaterVessel>
        <p className="text-callout font-semibold text-sky-ink">{left > 0 ? t('left', { amount: formatVolume(left) }) : t('goalReached')}</p>
        <div className="flex w-full flex-wrap justify-center gap-2">
          {data?.containers.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => void add(c.amountMl, c.id)}
              className="flex h-11 items-center gap-1.5 rounded-full bg-surface px-4 text-subhead font-semibold text-sky-ink transition-transform duration-base ease-spring active:scale-95"
            >
              <Plus aria-hidden size={ICON_SIZE.s} strokeWidth={2.5} />
              {c.name} · {formatVolume(c.amountMl)}
            </button>
          ))}
          <button
            type="button"
            onClick={() => openModuleSheet('water', 'add')}
            className="flex h-11 items-center rounded-full px-4 text-subhead font-semibold text-sky-ink underline-offset-4 active:underline"
          >
            {t('customAmount')}
          </button>
        </div>
      </section>

      <section aria-labelledby="water-logs" className="flex flex-col gap-2">
        <SectionTitle id="water-logs">{t('logs')}</SectionTitle>
        {data && data.logs.length === 0 ? (
          <p className="rounded-md bg-surface px-4 py-4 text-callout text-ink-2">{t('noLogs')}</p>
        ) : (
          <ul className="list-group overflow-hidden rounded-md bg-surface">
            {data?.logs.map((l) => (
              <ListRow
                key={l.id}
                icon={GlassWater}
                family="sky"
                title={formatVolume(l.amountMl)}
                value={formatTime(l.at)}
                onClick={() => openModuleSheet('water', 'edit', { id: l.id })}
              />
            ))}
          </ul>
        )}
      </section>

      <Suspense fallback={null}>
        <WaterWeek dayKey={dayKey} />
      </Suspense>

      <ListGroup header={t('settings.title')} footer={t('settings.reminderNote')}>
        <ListRow icon={Target} family="sky" title={t('settings.goal')} value={formatVolume(goalMl)} onClick={() => openModuleSheet('water', 'goal')} />
        <ListRow icon={GlassWater} family="sky" title={t('settings.containers')} onClick={() => openModuleSheet('water', 'containers')} />
        <li className="list-row flex flex-col gap-2 px-4 py-3">
          <span className="text-body text-ink">{t('settings.reminder')}</span>
          <SegmentedControl
            label={t('settings.reminder')}
            value={interval}
            onChange={(v) => void updateSettings(db, { water: { ...settings.water, reminderIntervalMin: v === 'off' ? null : Number(v) } })}
            options={INTERVALS.map((v) => ({ value: v, label: v === 'off' ? t('settings.reminderOff') : t('settings.reminderEvery', { value: v }) }))}
          />
        </li>
      </ListGroup>
    </Page>
  )
}
