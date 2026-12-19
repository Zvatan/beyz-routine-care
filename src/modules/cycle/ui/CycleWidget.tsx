import { Droplet, Flower2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import { formatDayMonth } from '../../../core/i18n/format'
import type { WidgetProps } from '../../../core/modules/types'
import { dayKeyToDate } from '../../../core/time'
import { toast } from '../../../design/components/toast'
import { WidgetCard } from '../../../design/components/WidgetCard'
import { ICON_SIZE } from '../../../design/icon'
import { endPeriod, startPeriod } from '../data/repo'
import { NS } from '../i18n'
import { useCycle } from './useCycle'

/** Bugün widget (PRD M02 catalogue "Döngü", X07): the cycle day and phase, the next period as an estimate, one tap to log. */
export default function CycleWidget({ size }: WidgetProps) {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const data = useCycle()
  if (!data)
    return (
      <WidgetCard family="rose" icon={Flower2} title={t('title')} to="/m/cycle" size={size}>
        {null}
      </WidgetCard>
    )
  const { prediction: p, periods, today } = data
  const running = periods.some((x) => x.endDayKey === null && x.startDayKey <= today)
  const date = (d: string) => formatDayMonth(dayKeyToDate(d as typeof today))

  async function toggle() {
    const r = running ? await endPeriod(db, today) : await startPeriod(db, today)
    if (!r) return
    toast(running ? t('ended', { date: date(today) }) : t('started', { date: date(today) }), {
      action: { label: tc('common.undo'), onPress: () => void r.undo() },
    })
  }

  return (
    <WidgetCard family="rose" icon={Flower2} title={t('title')} to="/m/cycle" size={size}>
      <div className="flex flex-1 flex-col justify-between gap-2">
        {p.status === 'ok' && p.cycleDay ? (
          <div className="flex flex-col">
            <span className="font-display text-num-display-m text-ink">{t('cycleDayShort', { day: p.cycleDay })}</span>
            {p.phase && <span className="text-footnote font-semibold text-rose-ink">{t(`phases.${p.phase}`)}</span>}
            {p.nextPeriod && (
              <span className="text-footnote text-ink-2">
                {t('widget.next', { date: date(p.nextPeriod.likely) })}
                {size !== 'S' && p.spread > 0
                  ? ` (${t('widget.nextRange', { from: date(p.nextPeriod.from), to: date(p.nextPeriod.to) })})`
                  : ''}
              </span>
            )}
          </div>
        ) : (
          <p className="text-subhead text-ink-2">{p.status === 'paused' ? t('paused') : t('widget.empty')}</p>
        )}
        {p.status !== 'paused' && (
          <button
            type="button"
            onClick={() => void toggle()}
            className="flex h-10 items-center gap-1.5 self-start rounded-full bg-surface px-4 text-subhead font-semibold text-rose-ink transition-transform duration-base ease-spring active:scale-95"
          >
            <Droplet aria-hidden size={ICON_SIZE.s} strokeWidth={2.5} />
            {running ? t('end') : t('start')}
          </button>
        )}
      </div>
    </WidgetCard>
  )
}
