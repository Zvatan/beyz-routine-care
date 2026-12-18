import { useMemo } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from 'recharts'
import type { ColorFamily } from '../../core/db/types'
import { DURATION } from '../motion'
import { CHART, scaleTicks, seriesColor, type ChartPoint, type ScaleOptions } from './theme'

export interface TimeSeriesChartProps extends Omit<ScaleOptions, 'goal'> {
  kind: 'bar' | 'line'
  data: readonly ChartPoint[]
  family: ColorFamily
  /** Value card text, e.g. 1250 → "1,3 L" */
  formatValue: (value: number) => string
  /** Axis labels when they need one unit for every tick (0 L / 1 L, not 0 ml / 1 L). Defaults to formatValue. */
  formatTick?: (value: number) => string
  /** Dashed threshold line, e.g. the daily water goal */
  goal?: { value: number; label: string }
  height?: number
}

const TICK = { fill: CHART.axisText, fontSize: 'var(--text-caption)' }

/** Value card: the value leads in ink, the label follows (dataviz). Opens on tap, hover and keyboard focus. */
function ValueCard({ active, payload, formatValue }: TooltipContentProps & { formatValue: (v: number) => string }) {
  const entry = payload?.[0]
  const point = entry?.payload as ChartPoint | undefined
  if (!active || !point || typeof entry?.value !== 'number') return null
  return (
    <div className="flex flex-col rounded-sm bg-ink px-3 py-2 text-bg shadow-bar">
      <span className="text-headline">{formatValue(entry.value)}</span>
      <span className="font-sans text-footnote">{point.title}</span>
    </div>
  )
}

/**
 * One series over time as bars (amounts: water, caffeine, sleep) or a line (scores: mood, energy), in the family's
 * mid tone (DESIGN_SYSTEM §7). Missing values stay gaps. Loaded lazily through `design/charts` — never import this
 * file directly, or Recharts lands in the first bundle.
 */
export default function TimeSeriesChart({
  kind,
  data,
  family,
  formatValue,
  formatTick = formatValue,
  goal,
  max,
  ticks,
  height = CHART.height,
}: TimeSeriesChartProps) {
  const rows = useMemo(() => data.map((p) => ({ ...p })), [data])
  const yTicks = useMemo(() => scaleTicks(data, { goal: goal?.value, max, ticks }), [data, goal?.value, max, ticks])
  const color = seriesColor(family)
  const domain: [number, number] = [yTicks[0] ?? 0, yTicks[yTicks.length - 1] ?? 0]
  const tooltip = (props: TooltipContentProps) => <ValueCard {...props} formatValue={formatValue} />

  const common = (
    <>
      <CartesianGrid vertical={false} stroke={CHART.grid} />
      <XAxis
        dataKey="label"
        axisLine={false}
        tickLine={false}
        tick={TICK}
        tickMargin={8}
        minTickGap={4}
        // Lines need room so the first and last markers are not cut in half; bars are padded by their band
        padding={kind === 'line' ? { left: 16, right: 16 } : undefined}
      />
      <YAxis
        orientation="right"
        axisLine={false}
        tickLine={false}
        tick={TICK}
        ticks={yTicks}
        domain={domain}
        allowDataOverflow
        tickFormatter={formatTick}
        width="auto"
      />
      {goal && (
        <ReferenceLine
          y={goal.value}
          stroke={CHART.goal}
          strokeDasharray="4 4"
          label={{ value: goal.label, position: 'insideTopLeft', fill: CHART.axisText, fontSize: 'var(--text-caption)' }}
        />
      )}
    </>
  )

  const margin = { top: 8, right: 0, bottom: 0, left: 0 }
  const style = { width: '100%', height }

  return (
    <div className="font-rounded tabular">
      {kind === 'bar' ? (
        <BarChart data={rows} responsive style={style} margin={margin} barCategoryGap="24%">
          {common}
          <Tooltip content={tooltip} cursor={{ fill: CHART.barCursor }} isAnimationActive={false} />
          <Bar
            dataKey="value"
            fill={color}
            radius={CHART.barRadius}
            maxBarSize={CHART.barMaxSize}
            isAnimationActive="auto"
            animationDuration={DURATION.slow * 1000}
          />
        </BarChart>
      ) : (
        <LineChart data={rows} responsive style={style} margin={margin}>
          {common}
          <Tooltip content={tooltip} cursor={{ stroke: CHART.grid, strokeWidth: 1 }} isAnimationActive={false} />
          <Line
            type="linear"
            dataKey="value"
            stroke={color}
            strokeWidth={CHART.lineWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
            connectNulls={false}
            dot={{ r: CHART.dotRadius, fill: color, stroke: CHART.surface, strokeWidth: CHART.ring }}
            activeDot={{ r: CHART.activeDotRadius, fill: color, stroke: CHART.surface, strokeWidth: CHART.ring }}
            isAnimationActive="auto"
            animationDuration={DURATION.slow * 1000}
          />
        </LineChart>
      )}
    </div>
  )
}
