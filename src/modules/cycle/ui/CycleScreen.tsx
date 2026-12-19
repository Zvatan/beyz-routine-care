import { CalendarPlus, Droplet, Flower2, Info, Pencil, Plus, Settings2, Stethoscope, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import { formatDayLong, formatDayMonth } from '../../../core/i18n/format'
import { openModuleSheet } from '../../../core/modules/lights'
import { dayKeyToDate, diffDays, type DayKey } from '../../../core/time'
import { Bloom } from '../../../design/components/Bloom'
import { Button, IconButton } from '../../../design/components/Button'
import { Page } from '../../../design/components/Page'
import { SectionTitle } from '../../../design/components/SectionTitle'
import { toast } from '../../../design/components/toast'
import { cx } from '../../../design/cx'
import { ICON_SIZE, ICON_STROKE } from '../../../design/icon'
import { endPeriod, saveCycleConfig, startPeriod } from '../data/repo'
import type { CyclePrediction } from '../domain/cycle'
import { NS } from '../i18n'
import { CycleCalendar, CycleHistory, CycleStats, YearMap } from './parts'
import { useCycle } from './useCycle'

const date = (d: DayKey) => formatDayMonth(dayKeyToDate(d))

/** A calm note box (DESIGN_SYSTEM §7 "Not kutusu"); never an alarm colour. */
function Note({
  tone,
  children,
  onDismiss,
  dismissLabel,
}: {
  tone: 'rose' | 'sun' | 'lavender'
  children: ReactNode
  onDismiss?: () => void
  dismissLabel?: string
}) {
  const cls = { rose: 'bg-rose-fill text-rose-ink', sun: 'bg-sun-fill text-sun-ink', lavender: 'bg-lavender-fill text-lavender-ink' }[tone]
  return (
    <div className={cx('flex items-start gap-3 rounded-sm px-4 py-3 text-subhead', cls)}>
      <Info aria-hidden size={ICON_SIZE.m} strokeWidth={ICON_STROKE} className="mt-0.5 shrink-0" />
      <div className="flex-1">{children}</div>
      {onDismiss && <IconButton icon={X} tone="ink" label={dismissLabel ?? ''} onClick={onDismiss} className="-my-2 -me-2" />}
    </div>
  )
}

/** The hero: cycle day, phase, the next period as a likely day with a range, the fertile window with its warning. */
function Summary({ prediction: p, running, today }: { prediction: CyclePrediction; running: boolean; today: DayKey }) {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()

  async function toggleBleeding() {
    const r = running ? await endPeriod(db, today) : await startPeriod(db, today)
    if (!r) return toast(running ? t('noRunning') : t('already'))
    toast(running ? t('ended', { date: date(today) }) : t('started', { date: date(today) }), {
      action: { label: tc('common.undo'), onPress: () => void r.undo() },
    })
  }

  return (
    <section aria-labelledby="cycle-summary" className="flex flex-col gap-4 rounded-lg bg-rose-fill p-5">
      <div className="flex items-start gap-3">
        <Bloom className="size-14" shape="blossom" fillClass="fill-rose-pop">
          <Flower2 aria-hidden size={ICON_SIZE.l} strokeWidth={ICON_STROKE} className="text-on-pop" />
        </Bloom>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 id="cycle-summary" className="font-display text-title-1 text-ink">
            {p.status === 'ok' && p.cycleDay ? t('cycleDay', { day: p.cycleDay }) : t('title')}
          </h2>
          {p.status === 'ok' && p.phase && (
            <p className="text-subhead text-rose-ink">
              <span className="font-semibold">{t(`phases.${p.phase}`)}</span> · {t(`phaseHints.${p.phase}`)}
            </p>
          )}
        </div>
      </div>

      {p.status === 'paused' && <p className="text-callout text-ink">{t('paused')}</p>}
      {p.status === 'empty' && <p className="text-callout text-ink">{t('empty')}</p>}

      {p.status === 'ok' && p.nextPeriod && (
        <div className="flex flex-col gap-1 rounded-md bg-surface p-4">
          <span className="text-footnote font-semibold text-ink-2">{p.hormonal ? t('nextExpected') : t('next')}</span>
          <span className="font-display text-title-2 text-ink">{formatDayLong(dayKeyToDate(p.nextPeriod.likely))}</span>
          {p.spread > 0 && (
            <span className="text-subhead text-ink-2">{t('range', { from: date(p.nextPeriod.from), to: date(p.nextPeriod.to) })}</span>
          )}
        </div>
      )}

      {p.status === 'ok' && p.fertile && p.ovulation && (
        <div className="flex flex-col gap-1 rounded-md bg-surface p-4">
          <span className="text-footnote font-semibold text-sky-ink">{t('fertile')}</span>
          <span className="font-display text-headline text-ink">
            {t('dayRange', { from: date(p.fertile.from), to: date(p.fertile.to) })}
          </span>
          <span className="text-subhead text-ink-2">{t('ovulation', { date: date(p.ovulation.likely) })}</span>
          <p className="mt-1 text-footnote text-ink-2">{t('fertileNote')}</p>
          <p className="text-footnote font-semibold text-rose-ink">{t('warning')}</p>
        </div>
      )}

      {p.status === 'ok' && (p.projected || p.source !== 'history') && (
        <p className="text-footnote text-ink-2">
          {p.projected ? t('projected') : t(`source.${p.source === 'config' ? 'config' : 'default'}`)}
        </p>
      )}

      {p.status !== 'paused' && (
        <div className="flex flex-col gap-2">
          <Button size="full" icon={Droplet} onClick={() => void toggleBleeding()}>
            {running ? t('end') : t('start')}
          </Button>
          <Button size="full" variant="surface" icon={CalendarPlus} onClick={() => openModuleSheet('cycle', 'day', {})}>
            {t('logToday')}
          </Button>
        </div>
      )}
    </section>
  )
}

/** `#/m/cycle` (PRD M09 + X07): summary, notes, the coloured calendar, periods, history, statistics, year map, info. */
export function CycleScreen() {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const data = useCycle()
  if (!data)
    return (
      <Page title={t('title')} variant="sub" backLabel={tc('tabs.today')} backTo="/">
        {null}
      </Page>
    )
  const { prediction: p, periods, config, today } = data
  const running = periods.some((x) => x.endDayKey === null && x.startDayKey <= today)
  const flagged = p.cycles.filter((c) => c.excluded).length
  const showGentle = p.gentleNote && config.gentleDismissedFor !== (p.currentStart ?? undefined)

  return (
    <Page
      title={t('title')}
      variant="sub"
      backLabel={tc('tabs.today')}
      backTo="/"
      actions={<IconButton icon={Settings2} label={t('settings')} onClick={() => openModuleSheet('cycle', 'settings', {})} />}
    >
      <Summary prediction={p} running={running} today={today} />

      {(p.hormonal || p.irregular || showGentle || flagged > 0) && (
        <div className="flex flex-col gap-2">
          {p.hormonal && <Note tone="lavender">{t('hormonal')}</Note>}
          {p.irregular && <Note tone="sun">{t('irregular')}</Note>}
          {flagged > 0 && <Note tone="sun">{t('flagged', { count: flagged })}</Note>}
          {showGentle && (
            <Note
              tone="rose"
              dismissLabel={t('dismiss')}
              onDismiss={() => void saveCycleConfig(db, { gentleDismissedFor: p.currentStart ?? undefined })}
            >
              <span className="flex items-start gap-1.5">
                <Stethoscope aria-hidden size={ICON_SIZE.s} strokeWidth={ICON_STROKE} className="mt-0.5 shrink-0" />
                <span>
                  <span className="font-semibold">{t('gentle')}</span> {t('gentleWhy')}
                </span>
              </span>
            </Note>
          )}
        </div>
      )}

      <CycleCalendar prediction={p} periods={periods} today={today} />

      <section aria-labelledby="cycle-periods" className="flex flex-col gap-2">
        <SectionTitle id="cycle-periods">{t('periods')}</SectionTitle>
        {periods.length > 0 && (
          <ul className="list-group overflow-hidden rounded-md bg-surface">
            {[...periods]
              .reverse()
              .slice(0, 12)
              .map((x) => (
                <li key={x.id} className="list-row">
                  <button
                    type="button"
                    onClick={() => openModuleSheet('cycle', 'period', { id: x.id })}
                    className="flex min-h-13 w-full items-center gap-3 ps-4 text-start"
                  >
                    <span aria-hidden className="size-3 shrink-0 rounded-full bg-period" />
                    <span className="list-row-body flex min-h-13 flex-1 items-center justify-between gap-2 pe-4">
                      <span className="text-body text-ink">
                        {date(x.startDayKey)} – {x.endDayKey ? date(x.endDayKey) : t('ongoing')}
                      </span>
                      <span className="flex items-center gap-2 text-footnote text-ink-3 tabular">
                        {x.endDayKey ? t('periodDays', { count: diffDays(x.startDayKey, x.endDayKey) + 1 }) : null}
                        <Pencil aria-hidden size={ICON_SIZE.s} strokeWidth={ICON_STROKE} />
                      </span>
                    </span>
                  </button>
                </li>
              ))}
          </ul>
        )}
        <Button variant="surface" icon={Plus} onClick={() => openModuleSheet('cycle', 'period', {})}>
          {t('addPeriod')}
        </Button>
      </section>

      <CycleHistory prediction={p} />
      <CycleStats prediction={p} />
      <YearMap prediction={p} periods={periods} today={today} />

      <section aria-labelledby="cycle-info" className="flex flex-col gap-2 rounded-lg bg-surface p-4">
        <h2 id="cycle-info" className="font-display text-title-3 text-ink">
          {t('info')}
        </h2>
        <p className="rounded-sm bg-rose-fill px-4 py-3 text-subhead text-rose-ink">{t('warning')}</p>
        <p className="text-footnote text-ink-2">{t('sources')}</p>
      </section>
    </Page>
  )
}
