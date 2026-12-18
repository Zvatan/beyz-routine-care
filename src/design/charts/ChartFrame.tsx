import { Suspense, useId, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { SectionTitle } from '../components/SectionTitle'
import { Skeleton } from '../components/Skeleton'
import { CHART } from './theme'

export interface ChartTableRow {
  key: string
  label: string
  value: string
}

interface ChartFrameProps {
  title: string
  /** Period selector etc. — one row above the card, never inside it (dataviz) */
  controls?: ReactNode
  /** Screen-reader summary of what the chart shows */
  summary: string
  /** The same data as a table: the chart's WCAG equivalent (DESIGN_SYSTEM §7, §12) */
  table: { labelHeader: string; valueHeader: string; rows: readonly ChartTableRow[] }
  height?: number
  /** The (lazy) chart */
  children: ReactNode
}

/** Chart card: title row, the chart or its table, and the toggle between them. Recharts-free, so it stays light. */
export function ChartFrame({ title, controls, summary, table, height = CHART.height, children }: ChartFrameProps) {
  const { t } = useTranslation()
  const id = useId()
  const [asTable, setAsTable] = useState(false)

  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <SectionTitle id={id}>{title}</SectionTitle>
        {controls}
      </div>
      <div className="flex flex-col rounded-lg bg-surface px-3 pt-4 pb-1">
        <p className="sr-only">{summary}</p>
        {asTable ? (
          <table className="w-full text-subhead">
            <caption className="sr-only">{title}</caption>
            <thead>
              <tr>
                <th scope="col" className="px-1 pb-2 text-start text-footnote font-semibold text-ink-3">
                  {table.labelHeader}
                </th>
                <th scope="col" className="px-1 pb-2 text-end text-footnote font-semibold text-ink-3">
                  {table.valueHeader}
                </th>
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row) => (
                <tr key={row.key} className="border-t border-hairline">
                  <th scope="row" className="px-1 py-2 text-start font-normal text-ink">
                    {row.label}
                  </th>
                  <td className="px-1 py-2 text-end font-rounded tabular text-ink">{row.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          // Fixed height while the chart chunk loads: no layout jump
          <Suspense fallback={<div style={{ height }} className="flex items-center"><Skeleton className="w-full" /></div>}>
            {children}
          </Suspense>
        )}
        <div className="flex justify-end">
          <button
            type="button"
            aria-pressed={asTable}
            onClick={() => setAsTable((v) => !v)}
            className="h-11 px-2 text-subhead font-semibold text-accent transition-opacity duration-fast active:opacity-60"
          >
            {asTable ? t('charts.showChart') : t('charts.showTable')}
          </button>
        </div>
      </div>
    </section>
  )
}
