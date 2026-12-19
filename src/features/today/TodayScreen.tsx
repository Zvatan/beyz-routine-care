import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'
import { getCheckin } from '../../core/checkin/checkin'
import { db } from '../../core/db/db'
import { getMeta, mergeSettings } from '../../core/db/repo'
import { formatDayLong } from '../../core/i18n/format'
import { useModuleLights } from '../../core/modules/lights'
import { MODULES } from '../../core/modules/registry'
import { toDayKey } from '../../core/time'
import { Page } from '../../design/components/Page'
import { GARDENS } from '../../design/components/gardens'
import { SectionTitle } from '../../design/components/SectionTitle'
import { Sheet } from '../../design/components/Sheet'
import { cx } from '../../design/cx'
import { useFirstBloom } from '../../design/dial/useFirstBloom'
import { useNow } from '../../design/dial/useNow'
import { FAMILY } from '../../design/family'
import { openCheckin } from '../checkin/store'
import { MissedReminders } from '../reminders/MissedReminders'
import { useReminders } from '../reminders/useReminders'
import { DialSection } from './DialSection'
import { FeaturedCard } from './FeaturedCard'
import { pickFeatured } from './featured'
import { SetupCard } from './SetupCard'
import { Timeline } from './Timeline'
import { useDialLayers, useTimeline } from './useDayLayers'
import { useWidgets } from './useWidgets'
import { WidgetGrid } from './WidgetGrid'

type GreetingKey = 'night' | 'morning' | 'day' | 'evening'

function greetingFor(hour: number): GreetingKey {
  if (hour >= 5 && hour < 11) return 'morning'
  if (hour >= 11 && hour < 17) return 'day'
  if (hour >= 17 && hour < 22) return 'evening'
  return 'night'
}

/** Everything Today needs from the core tables in one live query; re-read every minute (the day may turn). */
function useTodayData(minuteKey: number) {
  return useLiveQuery(async () => {
    const [stored, profile, lastBackupAt] = await Promise.all([db.settings.get('settings'), db.profile.get('profile'), getMeta(db, 'lastBackupAt')])
    const settings = mergeSettings(stored)
    const dayKey = toDayKey(minuteKey * 60_000, settings.dayStartMinutes)
    const [morning, evening] = await Promise.all([getCheckin(db, 'morning', dayKey), getCheckin(db, 'evening', dayKey)])
    return { settings, profile, hasBackup: typeof lastBackupAt === 'number', morning, evening }
  }, [minuteKey])
}

/** Bugün (PRD M02): greeting, the flower, the card of the moment, missed reminders, widgets, the day's timeline. */
export function TodayScreen() {
  const { t } = useTranslation()
  const now = useNow()
  const nowMs = now.getTime()
  const { enabled, lights } = useModuleLights()
  const [params, setParams] = useSearchParams()
  const [timelineOpen, setTimelineOpen] = useState(false)

  const minuteKey = Math.floor(nowMs / 60_000)
  const data = useTodayData(minuteKey)
  const dayStart = data?.settings.dayStartMinutes ?? 240
  const dayKey = toDayKey(nowMs, dayStart)
  const bloom = useFirstBloom(dayKey)
  const layers = useDialLayers(dayKey, nowMs)
  const timeline = useTimeline(dayKey, nowMs)
  const widgets = useWidgets()
  const reminders = useReminders()

  // A reminder or link can ask for a check-in: #/?checkin=morning
  const asked = params.get('checkin')
  useEffect(() => {
    if (asked !== 'morning' && asked !== 'evening') return
    openCheckin(asked)
    setParams({}, { replace: true })
  }, [asked, setParams])

  const featured = data
    ? pickFeatured({
        clock: now.getHours() * 60 + now.getMinutes(),
        dayStart,
        windows: data.settings.checkin,
        morning: data.morning,
        evening: data.evening,
        bedtime: enabled.has('sleep') ? data.profile?.usualSleep?.bedtime : undefined,
        sleeping: !!layers?.sleeping,
      })
    : null
  const name = data?.profile?.displayName?.trim() || undefined
  const greeting = t(`today.greeting.${greetingFor(now.getHours())}`)
  const preparing = MODULES.filter((m) => enabled.has(m.id) && !lights.has(m.id))

  return (
    <Page
      title={t('today.title')}
      largeTitle={name ? t('today.hello', { greeting, name }) : greeting}
      subtitle={formatDayLong(now)}
      garden={GARDENS.today}
    >
      <DialSection now={now} dayStart={dayStart} bloom={bloom} layers={layers} onDetails={() => setTimelineOpen(true)} />

      <FeaturedCard featured={featured} />
      <MissedReminders reminders={reminders} />
      {data && <SetupCard hasModules={enabled.size > 0} hasBackup={data.hasBackup} />}

      {widgets && <WidgetGrid dayKey={dayKey} widgets={widgets} />}

      {preparing.length > 0 && (
        <section aria-labelledby="preparing" className="flex flex-col gap-2">
          <SectionTitle id="preparing">{t('today.preparing')}</SectionTitle>
          <ul className="flex flex-wrap gap-2">
            {preparing.map((m) => (
              <li key={m.id}>
                <Link to={`/m/${m.id}`} className={cx('flex h-9 items-center rounded-full px-4 text-subhead font-semibold', FAMILY[m.family].fillBg, FAMILY[m.family].inkText)}>
                  {t(`modules.names.${m.id}`)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {lights.size > 0 && (
        <section aria-labelledby="timeline" className="flex flex-col gap-2">
          <SectionTitle id="timeline">{t('timeline.title')}</SectionTitle>
          {timeline && <Timeline items={timeline} headingId="timeline" />}
        </section>
      )}

      <Sheet open={timelineOpen} onClose={() => setTimelineOpen(false)} title={t('timeline.title')} detent="large">
        {timeline && <Timeline items={timeline} />}
      </Sheet>
    </Page>
  )
}

