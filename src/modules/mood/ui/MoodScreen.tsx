import { useLiveQuery } from 'dexie-react-hooks'
import { HeartHandshake } from 'lucide-react'
import { Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import { useToday } from '../../../core/hooks/useToday'
import { formatNumber, formatTime } from '../../../core/i18n/format'
import { openModuleSheet } from '../../../core/modules/lights'
import { ListRow } from '../../../design/components/ListGroup'
import { Page } from '../../../design/components/Page'
import { ScalePicker } from '../../../design/components/ScalePicker'
import { SectionTitle } from '../../../design/components/SectionTitle'
import { ICON_SIZE, ICON_STROKE } from '../../../design/icon'
import { dayAverages, dayEntries, isLowStretch } from '../data/repo'
import { NS } from '../i18n'
import MoodWeek from './MoodWeek'
import { level, MOOD_ICONS, useScaleOptions } from './options'

/** Module screen: today (average + how do you feel) → entries → week → a gentle note on a long low stretch. */
export function MoodScreen() {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const { dayKey } = useToday()
  const options = useScaleOptions()
  const data = useLiveQuery(async () => {
    const [entries, low] = await Promise.all([dayEntries(db, dayKey), isLowStretch(db, dayKey)])
    return { entries, avg: dayAverages(entries), low }
  }, [dayKey])
  const avg = data?.avg

  return (
    <Page title={t('title')} variant="sub" backLabel={tc('tabs.today')} backTo="/">
      <section className="flex flex-col gap-4 rounded-lg bg-sun-fill px-4 pt-5 pb-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-col">
            <span className="text-subhead font-semibold text-sun-ink">{t('todayAverage')}</span>
            <span className="font-display text-title-1 text-ink">{avg?.mood != null ? t(`moods.${level(avg.mood)}`) : '—'}</span>
            {avg?.energy != null && (
              <span className="text-subhead text-ink-2">
                {t('energy')}: {t(`energies.${level(avg.energy)}`)} ({formatNumber(avg.energy)})
              </span>
            )}
          </div>
          {avg?.mood != null &&
            (() => {
              const Icon = MOOD_ICONS[Number(level(avg.mood)) - 1] ?? MOOD_ICONS[2]
              return <Icon aria-hidden size={56} strokeWidth={1.75} className="text-sun-ink" />
            })()}
        </div>
        <span className="text-headline text-ink">{t('howAreYou')}</span>
        <ScalePicker label={t('howAreYou')} options={options.mood} value={null} onChange={(mood) => openModuleSheet('mood', 'entry', { mood })} family="sun" />
      </section>

      {data?.low && (
        <p className="flex gap-3 rounded-sm bg-lavender-fill px-4 py-3 text-subhead text-lavender-ink">
          <HeartHandshake aria-hidden size={ICON_SIZE.m} strokeWidth={ICON_STROKE} className="mt-0.5 shrink-0" />
          {t('lowNote')}
        </p>
      )}

      <section aria-labelledby="mood-entries" className="flex flex-col gap-2">
        <SectionTitle id="mood-entries">{t('entries')}</SectionTitle>
        {data && data.entries.length === 0 ? (
          <p className="rounded-md bg-surface px-4 py-4 text-callout text-ink-2">{t('noEntries')}</p>
        ) : (
          <ul className="list-group overflow-hidden rounded-md bg-surface">
            {data?.entries.map((e) => (
              <ListRow
                key={e.id}
                icon={MOOD_ICONS[Number(level(e.mood ?? 3)) - 1] ?? MOOD_ICONS[2]}
                family="sun"
                title={e.mood != null ? t(`moods.${level(e.mood)}`) : `${t('energy')}: ${t(`energies.${level(e.energy ?? 3)}`)}`}
                subtitle={[e.mood != null && e.energy != null ? `${t('energy')}: ${t(`energies.${level(e.energy)}`)}` : null, ...e.emotions.map((x) => t(`emotions.${x as 'calm'}`))].filter(Boolean).join(' · ') || undefined}
                value={formatTime(e.at)}
                onClick={() => openModuleSheet('mood', 'entry', { id: e.id })}
              />
            ))}
          </ul>
        )}
      </section>

      <Suspense fallback={null}>
        <MoodWeek dayKey={dayKey} />
      </Suspense>
    </Page>
  )
}
