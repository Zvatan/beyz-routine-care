import { lazy } from 'react'

/**
 * Charts (DESIGN_SYSTEM §7, ARCHITECTURE §19). Recharts stays out of the first bundle: the chart itself is only
 * reachable through this lazy component; the frame, table and helpers are Recharts-free.
 */
export const TimeSeriesChart = lazy(() => import('./TimeSeriesChart'))
export type { TimeSeriesChartProps } from './TimeSeriesChart'
export { ChartFrame, type ChartTableRow } from './ChartFrame'
export { CHART, niceTicks, scaleTicks, seriesColor, SERIES_ORDER, summarize, type ChartPoint, type ChartSummary } from './theme'
