import { useLiveQuery } from 'dexie-react-hooks'
import { Check, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { db } from '../../core/db/db'
import { getMeta } from '../../core/db/repo'
import { formatDayLong, formatDuration, formatPercent, formatTime } from '../../core/i18n/format'
import { MODULES } from '../../core/modules/registry'
import { getEnabledModuleIds } from '../../core/modules/repo'
import { isStandalone } from '../../core/pwa/platform'
import { DEFAULT_DAY_START_MINUTES, toDayKey } from '../../core/time'
import { Page } from '../../design/components/Page'
import { SectionTitle } from '../../design/components/SectionTitle'
import { cx } from '../../design/cx'
import { RhythmDial } from '../../design/dial/RhythmDial'
import { dayElapsed, MINUTES_PER_DAY } from '../../design/dial/geometry'
import { useFirstBloom } from '../../design/dial/useFirstBloom'
import { useNow } from '../../design/dial/useNow'
import { FAMILY } from '../../design/family'
import { ICON_SIZE, ICON_STROKE } from '../../design/icon'
import { MODULE_ICONS } from '../../design/moduleIcons'

type GreetingKey = 'night' | 'morning' | 'day' | 'evening'

function greetingFor(hour: number): GreetingKey {
  if (hour >= 5 && hour < 11) return 'morning'
  if (hour >= 11 && hour < 17) return 'day'
  if (hour >= 17 && hour < 22) return 'evening'
  return 'night'
}

/** Everything Today needs from the database in one live query. */
function useTodayData() {
  return useLiveQuery(async () => {
    const [settings, profile, enabled, lastBackupAt] = await Promise.all([
      db.settings.get('settings'),
      db.profile.get('profile'),
      getEnabledModuleIds(db),
      getMeta(db, 'lastBackupAt'),
    ])
    return {
      dayStart: settings?.dayStartMinutes ?? DEFAULT_DAY_START_MINUTES,
      name: profile?.displayName?.trim() || undefined,
      enabled,
      hasBackup: typeof lastBackupAt === 'number',
    }
  }, [])
}

export function TodayScreen() {
  const { t } = useTranslation()
  const now = useNow()
  const data = useTodayData()
  const [standalone] = useState(() => isStandalone())
  const bloom = useFirstBloom(toDayKey(now))

  const minutes = now.getHours() * 60 + now.getMinutes()
  const dayStart = data?.dayStart ?? DEFAULT_DAY_START_MINUTES
  const elapsed = dayElapsed(minutes, dayStart)
  const time = formatTime(now)
  const greeting = t(`today.greeting.${greetingFor(now.getHours())}`)

  const steps = [
    { key: 'install', to: '/install', title: t('today.setupInstall'), hint: t('today.setupInstallHint'), done: standalone },
    { key: 'modules', to: '/profile/modules', title: t('today.setupModules'), hint: t('today.setupModulesHint'), done: !!data?.enabled.size },
    { key: 'backup', to: '/profile/data', title: t('today.setupBackup'), hint: t('today.setupBackupHint'), done: !!data?.hasBackup },
  ]
  const doneCount = steps.filter((s) => s.done).length
  const enabledModules = MODULES.filter((m) => data?.enabled.has(m.id))

  return (
    <Page
      title={t('today.title')}
      largeTitle={data?.name ? t('today.hello', { greeting, name: data.name }) : greeting}
      subtitle={formatDayLong(now)}
    >
      <section className="flex flex-col items-center gap-2">
        <RhythmDial
          minutes={minutes}
          dayStartMinutes={dayStart}
          bloom={bloom}
          label={t('today.dialLabel', { time, percent: formatPercent(elapsed) })}
        >
          <span className="font-display text-dial-time font-semibold tabular text-sun-ink">{time}</span>
        </RhythmDial>
        <p className="text-subhead text-ink-2 tabular">
          {t('today.dialDayLeft', { duration: formatDuration((1 - elapsed) * MINUTES_PER_DAY) })}
        </p>
      </section>

      {data && doneCount < steps.length ? (
        <section aria-labelledby="setup" className="flex flex-col gap-1 rounded-lg bg-sun-fill px-2 pt-4 pb-2">
          <div className="flex items-center justify-between gap-3 px-3 pb-1">
            <SectionTitle id="setup" className="px-0">
              {t('today.setupTitle')}
            </SectionTitle>
            <span
              aria-label={t('today.setupProgressLabel', { done: doneCount, total: steps.length })}
              className="rounded-full bg-surface px-3 py-1 font-rounded text-footnote font-semibold tabular text-sun-ink"
            >
              {t('today.setupProgress', { done: doneCount, total: steps.length })}
            </span>
          </div>
          <ol className="flex flex-col">
            {steps.map((s, i) => (
              <li key={s.key}>
                <Link
                  to={s.to}
                  className="flex items-center gap-3 rounded-md px-3 py-3 transition-colors duration-fast active:bg-ink/5"
                >
                  <span
                    aria-hidden
                    className={cx(
                      'flex size-9 shrink-0 items-center justify-center rounded-full font-display text-headline',
                      s.done ? 'bg-sage-pop text-on-pop' : 'bg-surface text-ink',
                    )}
                  >
                    {s.done ? <Check size={ICON_SIZE.m} strokeWidth={2.75} /> : i + 1}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className={cx('text-headline', s.done ? 'text-ink-2 line-through' : 'text-ink')}>{s.title}</span>
                    <span className="text-footnote text-ink-2">{s.done ? t('today.stepDone') : s.hint}</span>
                  </span>
                  <ChevronRight aria-hidden size={ICON_SIZE.m} strokeWidth={ICON_STROKE} className="shrink-0 text-sun-ink" />
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ) : (
        data && <p className="px-1 text-callout text-ink-2">{t('today.allSet')}</p>
      )}

      {enabledModules.length > 0 && (
        <section aria-labelledby="my-modules" className="flex flex-col gap-2">
          <SectionTitle id="my-modules">{t('today.yourModules')}</SectionTitle>
          <ul className="grid grid-cols-2 gap-3">
            {enabledModules.map((m) => {
              const Icon = MODULE_ICONS[m.icon]
              return (
                <li key={m.id}>
                  <Link
                    to={`/m/${m.id}`}
                    className={cx(
                      'flex h-full min-h-34 flex-col justify-between gap-4 rounded-lg p-4 transition-transform duration-base ease-spring active:scale-96',
                      FAMILY[m.family].fillBg,
                    )}
                  >
                    <span aria-hidden className="flex size-11 items-center justify-center rounded-full bg-surface">
                      <Icon size={ICON_SIZE.l} strokeWidth={ICON_STROKE} className={FAMILY[m.family].inkText} />
                    </span>
                    <span className="flex flex-col">
                      <span className="text-headline text-ink">{t(`modules.names.${m.id}`)}</span>
                      <span className="text-footnote text-ink-2">{t('today.moduleSoon')}</span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </Page>
  )
}
