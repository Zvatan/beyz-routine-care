import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import type { PeriodRecord } from '../../../core/db/types'
import { formatDayLong, formatDayMonth, weekdayOptions } from '../../../core/i18n/format'
import { LOCALE } from '../../../core/i18n/i18n'
import { openModuleSheet } from '../../../core/modules/lights'
import { addDays, dayKeyToDate, parseDayKey, startOfWeek, type DayKey } from '../../../core/time'
import { MarkedDay } from '../../../design/components/MarkedDay'
import { SectionTitle } from '../../../design/components/SectionTitle'
import { cx } from '../../../design/cx'
import { cycleDaysBetween } from '../data/repo'
import { dayMark, symptomDays, type CyclePrediction, type DayTone } from '../domain/cycle'
import { NS } from '../i18n'
import { markLabel } from '../view'
import { symptomLabel } from '../symptoms'

const monthTitle = new Intl.DateTimeFormat(LOCALE, { month: 'long', year: 'numeric' })
const pad = (n: number) => String(n).padStart(2, '0')
const firstOfMonth = (y: number, m: number) => parseDayKey(`${y}-${pad(m + 1)}-01`)

interface Data {
  prediction: CyclePrediction
  periods: PeriodRecord[]
  today: DayKey
}

/**
 * The cycle calendar (PRD M09 "renkli menstrual takvim", DESIGN_SYSTEM §2.6): logged days filled, estimates dashed,
 * dotted or hatched, with the legend always under it. Tapping a day opens its log.
 */
export function CycleCalendar({ prediction, periods, today }: Data) {
  const { t: tc } = useTranslation()
  const [month, setMonth] = useState(() => firstOfMonth(dayKeyToDate(today).getFullYear(), dayKeyToDate(today).getMonth()))
  const first = dayKeyToDate(month)
  const gridStart = startOfWeek(month, 1)
  const days = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i))
  const inMonth = (d: DayKey) => d.slice(0, 7) === month.slice(0, 7)
  const visible = days.slice(35).some(inMonth) ? days : days.slice(0, 35)
  const spots = useLiveQuery(
    async () =>
      new Set(
        (await cycleDaysBetween(db, visible[0] ?? month, visible.at(-1) ?? month))
          .filter((d) => d.flow === 'spotting')
          .map((d) => d.dayKey),
      ),
    [month],
  )
  const shift = (delta: number) => setMonth(firstOfMonth(first.getFullYear(), first.getMonth() + delta))

  return (
    <section aria-labelledby="cycle-calendar" className="flex flex-col gap-3 rounded-lg bg-surface px-2 pt-4 pb-3">
      <div className="flex items-center justify-between gap-3 ps-3 pe-1.5">
        <h2 id="cycle-calendar" className="font-display text-title-3 text-ink first-letter:uppercase" aria-live="polite">
          {monthTitle.format(first)}
        </h2>
        <div className="flex gap-2">
          {[
            { icon: ChevronLeft, label: tc('calendar.prevMonth'), delta: -1 },
            { icon: ChevronRight, label: tc('calendar.nextMonth'), delta: 1 },
          ].map(({ icon: Icon, label, delta }) => (
            <button
              key={delta}
              type="button"
              aria-label={label}
              onClick={() => shift(delta)}
              className="flex size-10 items-center justify-center rounded-full bg-rose-fill text-rose-ink"
            >
              <Icon aria-hidden size={20} strokeWidth={2.25} />
            </button>
          ))}
        </div>
      </div>
      <div role="grid" aria-label={monthTitle.format(first)}>
        <div role="row" className="grid grid-cols-7">
          {weekdayOptions().map((w) => (
            <span key={w.value} role="columnheader" className="py-1 text-center text-caption font-semibold text-ink-3">
              {w.label}
            </span>
          ))}
        </div>
        {Array.from({ length: visible.length / 7 }, (_, row) => (
          <div key={row} role="row" className="grid grid-cols-7">
            {visible.slice(row * 7, row * 7 + 7).map((d) => {
              const mark = dayMark(prediction, periods, spots ?? new Set(), d, today)
              const words = markLabel(mark)
              return (
                <div key={d} role="gridcell" className="flex justify-center py-0.5">
                  <button
                    type="button"
                    onClick={() => openModuleSheet('cycle', 'day', { dayKey: d })}
                    aria-label={[formatDayLong(dayKeyToDate(d)), words, d === today ? tc('calendar.today') : ''].filter(Boolean).join(', ')}
                    aria-current={d === today ? 'date' : undefined}
                    className={cx(
                      'rounded-full font-rounded text-body tabular',
                      !inMonth(d) && 'opacity-45',
                      d === today && 'ring-2 ring-accent ring-offset-1 ring-offset-surface',
                    )}
                  >
                    <MarkedDay mark={mark} className={cx(!mark.tone && 'text-ink')}>
                      {Number(d.slice(8))}
                    </MarkedDay>
                  </button>
                </div>
              )
            })}
          </div>
        ))}
      </div>
      <Legend hormonal={prediction.hormonal} />
    </section>
  )
}

type LegendKey = 'period' | 'predicted' | 'range' | 'fertile' | 'ovulation' | 'spot' | 'late'
interface LegendItem {
  key: LegendKey
  tone?: DayTone
  marker?: 'spot' | 'ovulation'
}
const LEGEND: readonly LegendItem[] = [
  { key: 'period', tone: 'period' },
  { key: 'predicted', tone: 'predicted' },
  { key: 'range', tone: 'range' },
  { key: 'fertile', tone: 'fertile' },
  { key: 'ovulation', marker: 'ovulation' },
  { key: 'spot', marker: 'spot' },
  { key: 'late', tone: 'late' },
]

/** Always under the calendar (DESIGN_SYSTEM §2.6); fertile window and ovulation are left out with hormonal contraception. */
function Legend({ hormonal }: { hormonal: boolean }) {
  const { t } = useTranslation(NS)
  const items = LEGEND.filter((i) => !hormonal || (i.key !== 'fertile' && i.key !== 'ovulation'))
  return (
    <div className="flex flex-col gap-1.5 px-2">
      <h3 className="text-footnote font-semibold text-ink-2">{t('legendTitle')}</h3>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-1.5">
        {items.map((i) => (
          <li key={i.key} className="flex items-center gap-2 text-footnote text-ink-2">
            <MarkedDay mark={{ tone: i.tone, marker: i.marker }} small />
            {t(`legend.${i.key}`)}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** 12 rows × 31 days (PRD M09 "yıllık döngü haritası"): logged period days filled, estimates in their tone. */
export function YearMap({ prediction, periods, today }: Data) {
  const { t } = useTranslation(NS)
  const year = dayKeyToDate(today).getFullYear()
  const months = Array.from({ length: 12 }, (_, m) => m)
  const tone = (d: DayKey) => dayMark(prediction, periods, new Set(), d, today).tone
  const CELL: Record<DayTone, string> = {
    period: 'bg-period',
    predicted: 'bg-rose-pop',
    range: 'bg-rose-fill',
    fertile: 'bg-sky-pop',
    late: 'bg-ink-3',
  }
  return (
    <section aria-labelledby="cycle-year" className="flex flex-col gap-3 rounded-lg bg-surface p-4">
      <SectionTitle id="cycle-year">{t('yearMap')}</SectionTitle>
      <div role="img" aria-label={t('yearMapLabel', { year })} className="flex flex-col gap-0.5">
        {months.map((m) => {
          const dim = new Date(year, m + 1, 0).getDate()
          const name = new Intl.DateTimeFormat(LOCALE, { month: 'short' }).format(new Date(year, m, 1))
          return (
            <div key={m} className="flex items-center gap-1">
              <span className="w-8 shrink-0 text-caption text-ink-3">{name}</span>
              <div className="grid flex-1 grid-cols-31 gap-0.5">
                {Array.from({ length: 31 }, (_, i) => {
                  if (i >= dim) return <span key={i} />
                  const d = parseDayKey(`${year}-${pad(m + 1)}-${pad(i + 1)}`)
                  const tn = tone(d)
                  return (
                    <span
                      key={i}
                      className={cx('aspect-square rounded-full', tn ? CELL[tn] : 'bg-surface-2', d === today && 'ring-1 ring-accent')}
                    />
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

/** Cycle length bars (PRD M09 "döngü geçmişi"); possible missed logs are marked, not hidden. */
export function CycleHistory({ prediction }: { prediction: CyclePrediction }) {
  const { t } = useTranslation(NS)
  const cycles = prediction.cycles.slice(-12)
  const longest = Math.max(40, ...cycles.map((c) => c.length))
  return (
    <section aria-labelledby="cycle-history" className="flex flex-col gap-3 rounded-lg bg-surface p-4">
      <SectionTitle id="cycle-history">{t('history')}</SectionTitle>
      {cycles.length === 0 ? (
        <p className="text-callout text-ink-2">{t('historyEmpty')}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {[...cycles].reverse().map((c) => (
            <li key={c.start} className="flex flex-col gap-1">
              <span className="flex justify-between text-footnote text-ink-2">
                <span>{formatDayMonth(dayKeyToDate(c.start))}</span>
                <span className="font-rounded font-semibold tabular text-ink">
                  {t('cycleLength', { count: c.length })}
                  {c.excluded ? ` · ${t('excludedLabel')}` : ''}
                </span>
              </span>
              <span
                className="h-3 overflow-hidden rounded-full bg-surface-2"
                role="img"
                aria-label={t('cycleOf', { date: formatDayMonth(dayKeyToDate(c.start)), count: c.length })}
              >
                <span
                  className={cx('block h-full rounded-full', c.excluded ? 'bg-ink-3' : 'bg-rose-mid')}
                  style={{ width: `${Math.min(100, (c.length / longest) * 100)}%` }}
                />
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** Averages, variability and symptoms by cycle day — from the user's own records only (PRD M09, X07). */
export function CycleStats({ prediction }: { prediction: CyclePrediction }) {
  const { t } = useTranslation(NS)
  const valid = prediction.cycles.filter((c) => !c.excluded)
  const lengths = valid.map((c) => c.length)
  const days = useLiveQuery(async () => {
    const first = prediction.cycles[0]?.start
    if (!first) return []
    return (await cycleDaysBetween(db, first, addDays(first, 3650))).map((d) => ({ dayKey: d.dayKey, symptoms: d.symptoms }))
  }, [prediction.cycles.length])
  const bySymptom = days ? symptomDays(prediction, days) : null
  const tiles = [
    {
      label: t('avgCycle'),
      value: lengths.length ? t('days', { count: Math.round(lengths.reduce((s, v) => s + v, 0) / lengths.length) }) : t('unknown'),
    },
    { label: t('avgPeriod'), value: prediction.periodLength ? t('days', { count: prediction.periodLength }) : t('unknown') },
    {
      label: t('variability'),
      value: lengths.length >= 2 ? t('variabilityValue', { min: Math.min(...lengths), max: Math.max(...lengths) }) : t('unknown'),
    },
  ]
  return (
    <section aria-labelledby="cycle-stats" className="flex flex-col gap-3">
      <SectionTitle id="cycle-stats">{t('stats')}</SectionTitle>
      <dl className="grid grid-cols-3 gap-2">
        {tiles.map((x) => (
          <div key={x.label} className="flex flex-col gap-1 rounded-md bg-rose-fill p-3">
            <dt className="text-caption text-ink-2">{x.label}</dt>
            <dd className="font-display text-headline text-ink tabular">{x.value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-col gap-2 rounded-md bg-surface p-4">
        <h3 className="text-headline text-ink">{t('symptomStats')}</h3>
        {bySymptom === null ? (
          <p className="text-callout text-ink-2">{t('statsNeedData', { count: Math.min(3, valid.length) })}</p>
        ) : bySymptom.size === 0 ? (
          <p className="text-callout text-ink-2">{t('historyEmpty')}</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {[...bySymptom.entries()]
              .sort((a, b) => b[1].count - a[1].count)
              .map(([symptom, s]) => (
                <li key={symptom} className="flex justify-between gap-3 text-subhead">
                  <span className="text-ink">{symptomLabel(symptom)}</span>
                  <span className="text-ink-2 tabular">{t('symptomStat', { count: s.count, days: s.commonDays.join(', ') })}</span>
                </li>
              ))}
          </ul>
        )}
      </div>
    </section>
  )
}
