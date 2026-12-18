import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LOCALE } from '../../core/i18n/i18n'
import { addDays, dayKeyToDate, startOfWeek, toDayKey } from '../../core/time'
import { Page } from '../../design/components/Page'
import { SectionTitle } from '../../design/components/SectionTitle'
import { cx } from '../../design/cx'

const weekdayLong = new Intl.DateTimeFormat(LOCALE, { weekday: 'long' })

/** Until there are records: this week's frame, honest about being empty, saying what will appear. */
export function InsightsScreen() {
  const { t } = useTranslation()
  const [today] = useState(() => toDayKey(Date.now()))
  const weekdays = t('calendar.weekdaysShort', { returnObjects: true }) as string[]
  const week = Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(today, 1), i))

  return (
    <Page title={t('insights.title')}>
      <section aria-labelledby="this-week" className="flex flex-col gap-2">
        <SectionTitle id="this-week">{t('insights.thisWeek')}</SectionTitle>
        <div className="rounded-lg bg-surface px-3 pt-4 pb-3">
          <ol className="grid h-44 grid-cols-7 items-end gap-2">
            {week.map((k, i) => {
              const isToday = k === today
              const future = k > today
              return (
                <li
                  key={k}
                  aria-label={t('insights.weekLabel', { day: weekdayLong.format(dayKeyToDate(k)) })}
                  className="flex h-full flex-col items-center justify-end gap-2"
                >
                  {/* Empty column: dashed pill for days with no records yet, a faint dotted one for days ahead */}
                  <span
                    aria-hidden
                    className={cx(
                      'w-full flex-1 rounded-full border-2',
                      isToday
                        ? 'border-dashed border-accent bg-accent-fill'
                        : future
                          ? 'border-dotted border-hairline'
                          : 'border-dashed border-ink-3/40 bg-bg',
                    )}
                  />
                  <span
                    aria-hidden
                    className={cx(
                      'flex h-7 w-full items-center justify-center rounded-full text-caption font-semibold',
                      isToday ? 'bg-accent text-on-accent' : 'text-ink-3',
                    )}
                  >
                    {weekdays[i]}
                  </span>
                </li>
              )
            })}
          </ol>
        </div>
      </section>

      <div className="flex flex-col gap-1.5 px-1">
        <h2 className="font-display text-title-3 text-ink">{t('insights.emptyTitle')}</h2>
        <p className="text-callout text-ink-2">{t('insights.emptyBody')}</p>
      </div>
    </Page>
  )
}
