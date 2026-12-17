import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LOCALE } from '../../core/i18n/i18n'
import { addDays, dayKeyToDate, startOfWeek, toDayKey } from '../../core/time'
import { Page } from '../../design/components/Page'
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
      <section aria-labelledby="this-week" className="flex flex-col gap-1.5">
        <h2 id="this-week" className="px-4 text-footnote text-ink-3">
          {t('insights.thisWeek')}
        </h2>
        <div className="rounded-lg bg-surface p-4">
          <ol className="grid h-36 grid-cols-7 items-end gap-2">
            {week.map((k, i) => {
              const isToday = k === today
              const future = k > today
              return (
                <li
                  key={k}
                  aria-label={t('insights.weekLabel', { day: weekdayLong.format(dayKeyToDate(k)) })}
                  className="flex h-full flex-col items-center justify-end gap-2"
                >
                  {/* Empty bar: dashed outline for days with no records yet, nothing for future days */}
                  <span
                    aria-hidden
                    className={cx(
                      'w-full flex-1 rounded-xs',
                      future ? 'bg-transparent' : 'border border-dashed border-hairline bg-bg',
                    )}
                  />
                  <span
                    aria-hidden
                    className={cx('text-caption tabular', isToday ? 'font-semibold text-lavender-ink' : 'text-ink-3')}
                  >
                    {weekdays[i]}
                  </span>
                </li>
              )
            })}
          </ol>
        </div>
      </section>

      <div className="flex flex-col gap-1 px-4">
        <h2 className="text-headline text-ink">{t('insights.emptyTitle')}</h2>
        <p className="text-callout text-ink-2">{t('insights.emptyBody')}</p>
      </div>
    </Page>
  )
}
