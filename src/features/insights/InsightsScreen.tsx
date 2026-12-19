import { ChartLine, ChevronLeft, ChevronRight } from 'lucide-react'
import { Suspense, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ErrorBoundary } from '../../app/ErrorBoundary'
import { useToday } from '../../core/hooks/useToday'
import { buildPeriod } from '../../core/i18n/period'
import { useModuleLights } from '../../core/modules/lights'
import { shiftPeriod, type DayKey, type PeriodKind } from '../../core/time'
import { EmptyState } from '../../design/components/EmptyState'
import { GARDENS } from '../../design/components/gardens'
import { Page } from '../../design/components/Page'
import { SegmentedControl } from '../../design/components/SegmentedControl'
import { Skeleton } from '../../design/components/Skeleton'
import { ICON_SIZE, ICON_STROKE } from '../../design/icon'

const KINDS: PeriodKind[] = ['week', 'month', 'year']

/** Analiz (PRD M20): one period picker for every enabled module's chart; each chart has a table twin. */
export function InsightsScreen() {
  const { t } = useTranslation()
  const { dayKey, settings } = useToday()
  const { lights, ready } = useModuleLights()
  const [kind, setKind] = useState<PeriodKind>('week')
  const [anchor, setAnchor] = useState<DayKey | null>(null)
  const period = buildPeriod(kind, anchor ?? dayKey, settings.weekStartsOn)
  const isCurrent = period.from <= dayKey && dayKey <= period.to
  const sections = [...lights].flatMap(([id, light]) => (light.insights ? [{ id, Chart: light.insights }] : []))

  return (
    <Page title={t('insights.title')} garden={GARDENS.insights}>
      <div className="flex flex-col gap-3">
        <SegmentedControl
          label={t('insights.period')}
          value={kind}
          onChange={(next) => {
            setKind(next)
            setAnchor(null)
          }}
          options={KINDS.map((k) => ({ value: k, label: t(`insights.periods.${k}`) }))}
        />
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            aria-label={t('insights.previous')}
            onClick={() => setAnchor(shiftPeriod(kind, period.from, -1))}
            className="flex size-11 items-center justify-center rounded-full bg-accent-fill text-accent"
          >
            <ChevronLeft aria-hidden size={ICON_SIZE.l} strokeWidth={ICON_STROKE} />
          </button>
          <h2 aria-live="polite" className="font-display text-title-3 text-ink">
            {period.title}
          </h2>
          <button
            type="button"
            aria-label={t('insights.next')}
            disabled={isCurrent}
            onClick={() => setAnchor(shiftPeriod(kind, period.from, 1))}
            className="flex size-11 items-center justify-center rounded-full bg-accent-fill text-accent disabled:opacity-40"
          >
            <ChevronRight aria-hidden size={ICON_SIZE.l} strokeWidth={ICON_STROKE} />
          </button>
        </div>
        {kind === 'year' && <p className="px-1 text-footnote text-ink-2">{t('insights.yearNote')}</p>}
      </div>

      {ready && sections.length === 0 ? (
        <EmptyState icon={ChartLine} family="sky" title={t('insights.emptyTitle')} body={t('insights.emptyBody')} />
      ) : (
        sections.map(({ id, Chart }) => (
          <ErrorBoundary key={id} context={`insights:${id}`} fallback={<p className="rounded-md bg-surface-2 px-4 py-3 text-footnote text-ink-2">{t('insights.sectionFailed')}</p>}>
            <Suspense fallback={<Skeleton />}>
              <Chart dayKey={dayKey} period={period} />
            </Suspense>
          </ErrorBoundary>
        ))
      )}
    </Page>
  )
}
