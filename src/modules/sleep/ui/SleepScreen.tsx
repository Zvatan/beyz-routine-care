import { useLiveQuery } from 'dexie-react-hooks'
import { Clock, Moon, Plus, Sunrise } from 'lucide-react'
import { Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import { useToday } from '../../../core/hooks/useToday'
import { formatDuration, formatTime } from '../../../core/i18n/format'
import { openModuleSheet } from '../../../core/modules/lights'
import { Button } from '../../../design/components/Button'
import { ListGroup, ListRow } from '../../../design/components/ListGroup'
import { Page } from '../../../design/components/Page'
import { SectionTitle } from '../../../design/components/SectionTitle'
import { toast } from '../../../design/components/toast'
import { DEFAULT_GOAL_MIN, ongoing, recentSessions, startSleep, usualNightMin, wakeUp } from '../data/repo'
import { averageNightMin, circularStdMin, RECOMMENDED_MIN, sleepDurationMin, sleepMidpoint, socialJetlagMin } from '../domain/sleep'
import { NS } from '../i18n'
import SleepWeek from './SleepWeek'

/** Module screen: last night + live mode → recent sessions → week chart → 7-day statistics → settings. */
export function SleepScreen() {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const { dayKey } = useToday()
  const data = useLiveQuery(async () => {
    const [recent, live, profile] = await Promise.all([recentSessions(db, dayKey, 7), ongoing(db), db.profile.get('profile')])
    return { recent, live, profile }
  }, [dayKey])

  const nights = data?.recent.filter((s) => s.type === 'night' && s.end !== null) ?? []
  const last = nights.filter((s) => s.dayKey === dayKey).at(-1)
  const lastMin = last ? sleepDurationMin(last) : null
  const goal = usualNightMin(data?.profile?.usualSleep) ?? DEFAULT_GOAL_MIN
  const midpoints = nights.map(sleepMidpoint).filter((m): m is number => m !== null)
  const work = data?.profile?.work
  const jetlag = work && work !== 'irregular' ? socialJetlagMin(nights, work.days) : null
  const average = averageNightMin(nights)
  const spread = circularStdMin(midpoints)

  async function toggle() {
    if (data?.live) {
      const done = await wakeUp(db)
      if (done) toast(t('ended', { duration: formatDuration(sleepDurationMin(done.session) ?? 0) }), { action: { label: tc('common.undo'), onPress: () => void done.undo() } })
    } else {
      const { undo } = await startSleep(db)
      toast(t('started'), { action: { label: tc('common.undo'), onPress: () => void undo() } })
    }
  }

  const stat = (label: string, value: number | null, format: (v: number) => string) => (
    <ListRow title={label} value={value === null ? t('stats.notEnough') : format(value)} />
  )

  return (
    <Page title={t('title')} variant="sub" backLabel={tc('tabs.today')} backTo="/">
      <section className="flex flex-col items-center gap-3 rounded-lg bg-lavender-fill px-4 pt-6 pb-4 text-center">
        <span className="text-subhead font-semibold text-lavender-ink">{data?.live ? t('sleeping') : t('lastNight')}</span>
        {data?.live ? (
          <span className="font-display text-num-display-l text-ink">{formatTime(data.live.start)}</span>
        ) : lastMin !== null && last ? (
          <>
            <span className="font-display text-num-display-l text-ink">{formatDuration(lastMin)}</span>
            <span className="text-callout text-ink-2 tabular">{t('range', { start: formatTime(last.start), end: formatTime(last.end ?? last.start) })}</span>
          </>
        ) : (
          <span className="text-callout text-ink-2">{t('noNight')}</span>
        )}
        <div className="flex w-full flex-col gap-2 pt-2">
          <Button size="full" icon={data?.live ? Sunrise : Moon} onClick={() => void toggle()}>
            {data?.live ? t('wakeUp') : t('startSleep')}
          </Button>
          <Button size="full" variant="secondary" icon={Plus} onClick={() => openModuleSheet('sleep', 'entry')}>
            {t('add')}
          </Button>
        </div>
      </section>

      <section aria-labelledby="sleep-recent" className="flex flex-col gap-2">
        <SectionTitle id="sleep-recent">{t('recent')}</SectionTitle>
        {data && data.recent.length === 0 ? (
          <p className="rounded-md bg-surface px-4 py-4 text-callout text-ink-2">{t('noSessions')}</p>
        ) : (
          <ul className="list-group overflow-hidden rounded-md bg-surface">
            {[...(data?.recent ?? [])].reverse().map((s) => (
              <ListRow
                key={s.id}
                icon={Moon}
                family="lavender"
                title={s.end === null ? t('sleeping') : formatDuration(sleepDurationMin(s) ?? 0)}
                subtitle={`${t(`types.${s.type}`)} · ${t('range', { start: formatTime(s.start), end: s.end === null ? '…' : formatTime(s.end) })}`}
                onClick={() => openModuleSheet('sleep', 'entry', { id: s.id })}
              />
            ))}
          </ul>
        )}
      </section>

      <Suspense fallback={null}>
        <SleepWeek dayKey={dayKey} />
      </Suspense>

      <ListGroup header={t('stats.title')} footer={t('stats.jetlagNote')}>
        {stat(t('stats.average'), average, formatDuration)}
        {stat(t('stats.regularity'), spread === null ? null : Math.round(spread), (v) => tc('units.minutes', { value: v }))}
        {stat(t('stats.jetlag'), jetlag, formatDuration)}
      </ListGroup>

      <ListGroup header={t('goal.title')} footer={goal < RECOMMENDED_MIN ? t('goal.recommended') : undefined}>
        <ListRow icon={Clock} family="lavender" title={t('goal.usual')} value={formatDuration(goal)} onClick={() => openModuleSheet('sleep', 'usual')} />
      </ListGroup>
    </Page>
  )
}
