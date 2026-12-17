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
import { DEFAULT_DAY_START_MINUTES } from '../../core/time'
import { Page } from '../../design/components/Page'
import { cx } from '../../design/cx'
import { RhythmDial } from '../../design/dial/RhythmDial'
import { dayElapsed, MINUTES_PER_DAY } from '../../design/dial/geometry'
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
    const [settings, enabled, lastBackupAt] = await Promise.all([
      db.settings.get('settings'),
      getEnabledModuleIds(db),
      getMeta(db, 'lastBackupAt'),
    ])
    return {
      dayStart: settings?.dayStartMinutes ?? DEFAULT_DAY_START_MINUTES,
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

  const minutes = now.getHours() * 60 + now.getMinutes()
  const dayStart = data?.dayStart ?? DEFAULT_DAY_START_MINUTES
  const elapsed = dayElapsed(minutes, dayStart)
  const time = formatTime(now)

  const steps = [
    { key: 'install', to: '/install', title: t('today.setupInstall'), hint: t('today.setupInstallHint'), done: standalone },
    { key: 'modules', to: '/profile/modules', title: t('today.setupModules'), hint: t('today.setupModulesHint'), done: !!data?.enabled.size },
    { key: 'backup', to: '/profile/data', title: t('today.setupBackup'), hint: t('today.setupBackupHint'), done: !!data?.hasBackup },
  ]
  const enabledModules = MODULES.filter((m) => data?.enabled.has(m.id))

  return (
    <Page title={t('today.title')} subtitle={formatDayLong(now)}>
      <section className="-mt-2 flex flex-col items-center gap-3">
        <RhythmDial
          minutes={minutes}
          dayStartMinutes={dayStart}
          label={t('today.dialLabel', { time, percent: formatPercent(elapsed) })}
        >
          <span className="font-rounded text-num-display-m tabular text-ink">{time}</span>
          <span className="text-footnote text-ink-3">{t(`today.greeting.${greetingFor(now.getHours())}`)}</span>
        </RhythmDial>
        <p className="text-subhead text-ink-2 tabular">
          {t('today.dialDayLeft', { duration: formatDuration((1 - elapsed) * MINUTES_PER_DAY) })}
        </p>
      </section>

      {data && steps.some((s) => !s.done) ? (
        <section aria-labelledby="setup" className="flex flex-col gap-1.5">
          <h2 id="setup" className="px-4 text-footnote text-ink-3">
            {t('today.setupTitle')}
          </h2>
          <ol className="overflow-hidden rounded-md bg-surface">
            {steps.map((s, i) => (
              <li key={s.key} className="list-row">
                <Link
                  to={s.to}
                  className="flex items-center gap-3 ps-4 transition-colors duration-fast active:bg-surface-2"
                >
                  <span
                    aria-hidden
                    className={cx(
                      'flex size-7 shrink-0 items-center justify-center rounded-full font-rounded text-subhead font-semibold',
                      s.done ? 'bg-sage-fill text-sage-ink' : 'bg-lavender-fill text-lavender-ink',
                    )}
                  >
                    {s.done ? <Check size={ICON_SIZE.s} strokeWidth={2.5} /> : i + 1}
                  </span>
                  <span className="list-row-body flex min-h-11 flex-1 items-center gap-3 py-3 pe-4">
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className={cx('text-body', s.done ? 'text-ink-3 line-through' : 'text-ink')}>{s.title}</span>
                      <span className="text-footnote text-ink-3">{s.done ? t('today.stepDone') : s.hint}</span>
                    </span>
                    <ChevronRight aria-hidden size={ICON_SIZE.m} strokeWidth={ICON_STROKE} className="shrink-0 text-ink-3" />
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ) : (
        data && <p className="px-4 text-center text-callout text-ink-2">{t('today.allSet')}</p>
      )}

      {enabledModules.length > 0 && (
        <section aria-labelledby="my-modules" className="flex flex-col gap-1.5">
          <h2 id="my-modules" className="px-4 text-footnote text-ink-3">
            {t('today.yourModules')}
          </h2>
          <ul className="grid grid-cols-2 gap-3">
            {enabledModules.map((m) => {
              const Icon = MODULE_ICONS[m.icon]
              return (
                <li key={m.id}>
                  <Link
                    to={`/m/${m.id}`}
                    className="flex h-full min-h-22 flex-col justify-between gap-3 rounded-lg bg-surface p-3.5 transition-transform duration-fast ease-standard active:scale-97"
                  >
                    <span aria-hidden className={cx('flex size-9 items-center justify-center rounded-sm', FAMILY[m.family].fillBg)}>
                      <Icon size={ICON_SIZE.m} strokeWidth={ICON_STROKE} className={FAMILY[m.family].inkText} />
                    </span>
                    <span className="flex flex-col">
                      <span className="text-headline text-ink">{t(`modules.names.${m.id}`)}</span>
                      <span className="text-footnote text-ink-3">{t('today.moduleSoon')}</span>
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
