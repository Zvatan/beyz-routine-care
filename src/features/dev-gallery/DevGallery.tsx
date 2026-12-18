import { GripVertical } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatLiters, formatNumber, formatVolume } from '../../core/i18n/format'
import { LOCALE } from '../../core/i18n/i18n'
import { getModule } from '../../core/modules/registry'
import type { ModuleId } from '../../core/modules/types'
import { addDays, dayKeyToDate, startOfWeek, toDayKey } from '../../core/time'
import { ChartFrame, summarize, TimeSeriesChart, type ChartPoint } from '../../design/charts'
import { Page } from '../../design/components/Page'
import { SectionTitle } from '../../design/components/SectionTitle'
import { cx } from '../../design/cx'
import { FAMILY } from '../../design/family'
import { ICON_SIZE, ICON_STROKE } from '../../design/icon'
import { MODULE_ICONS } from '../../design/moduleIcons'
import { SortableItem, SortableList } from '../../design/sortable'

/**
 * `#/dev` — development-only gallery (registered only when import.meta.env.DEV) to see shared components with sample
 * data in a real browser before their screens exist. Never part of a production build.
 */
const dayTitle = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'long', weekday: 'long' })
const WATER = [1800, 2300, 1500, null, 2100, 2600, 900]
const MOOD = [3, 4, 4, null, 2, 4, 5]

function useWeek(values: readonly (number | null)[]): ChartPoint[] {
  const { t } = useTranslation()
  const weekdays = t('calendar.weekdaysShort', { returnObjects: true }) as string[]
  const [monday] = useState(() => startOfWeek(toDayKey(Date.now()), 1))
  return useMemo(
    () =>
      values.map((value, i) => {
        const key = addDays(monday, i)
        return { key, label: weekdays[i] ?? key, title: dayTitle.format(dayKeyToDate(key)), value }
      }),
    [monday, values, weekdays],
  )
}

export function DevGallery() {
  const { t } = useTranslation()
  const water = useWeek(WATER)
  const mood = useWeek(MOOD)
  const [order, setOrder] = useState<ModuleId[]>(['water', 'sleep', 'mood', 'caffeine'])
  const label = useCallback((id: ModuleId) => t(`modules.names.${id}`), [t])

  const rows = (points: ChartPoint[], format: (v: number) => string) =>
    points.map((p) => ({ key: p.key, label: p.title, value: p.value === null ? '—' : format(p.value) }))
  const summary = (points: ChartPoint[], format: (v: number) => string) => {
    const s = summarize(points)
    return s
      ? t('charts.summary', { max: format(s.max), maxTitle: s.maxTitle, average: format(s.average) })
      : t('charts.summaryEmpty')
  }

  return (
    <Page title={t('app.shortName')} variant="sub" backLabel={t('tabs.today')} backTo="/">
      <ChartFrame
        title={t('modules.names.water')}
        summary={summary(water, formatVolume)}
        table={{ labelHeader: t('tabs.calendar'), valueHeader: t('modules.names.water'), rows: rows(water, formatVolume) }}
      >
        <TimeSeriesChart
          kind="bar"
          data={water}
          family="sky"
          formatValue={formatVolume}
          formatTick={(ml) => formatLiters(ml, 0)}
          goal={{ value: 2100, label: t('charts.goal', { value: formatVolume(2100) }) }}
        />
      </ChartFrame>

      <ChartFrame
        title={t('modules.names.mood')}
        summary={summary(mood, (v) => formatNumber(v))}
        table={{ labelHeader: t('tabs.calendar'), valueHeader: t('modules.names.mood'), rows: rows(mood, (v) => formatNumber(v)) }}
      >
        <TimeSeriesChart kind="line" data={mood} family="sun" formatValue={(v) => formatNumber(v)} ticks={[1, 3, 5]} />
      </ChartFrame>

      <section className="flex flex-col gap-2">
        <SectionTitle>{t('today.yourModules')}</SectionTitle>
        <SortableList ids={order} itemLabel={label} onReorder={setOrder}>
          <ul className="flex flex-col gap-2">
            {order.map((id, index) => {
              const mod = getModule(id)
              const Icon = MODULE_ICONS[mod.icon]
              return (
                <SortableItem key={id} id={id} index={index} className="rounded-md">
                  <div className={cx('flex items-center gap-3 rounded-md px-4 py-3', FAMILY[mod.family].fillBg)}>
                    <Icon aria-hidden size={ICON_SIZE.m} strokeWidth={ICON_STROKE} className={FAMILY[mod.family].inkText} />
                    <span className="flex-1 text-headline text-ink">{label(id)}</span>
                    <GripVertical aria-hidden size={ICON_SIZE.m} strokeWidth={ICON_STROKE} className="text-ink-3" />
                  </div>
                </SortableItem>
              )
            })}
          </ul>
        </SortableList>
      </section>
    </Page>
  )
}
