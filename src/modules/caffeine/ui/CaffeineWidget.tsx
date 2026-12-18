import { Coffee, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import { useClock } from '../../../core/hooks/useToday'
import { formatTime } from '../../../core/i18n/format'
import type { WidgetProps } from '../../../core/modules/types'
import { toast } from '../../../design/components/toast'
import { WidgetCard } from '../../../design/components/WidgetCard'
import { ICON_SIZE } from '../../../design/icon'
import { addCaffeine } from '../data/repo'
import { NS } from '../i18n'
import { useCaffeineDay } from './useCaffeineDay'

/** Today's caffeine, the bedtime estimate and the last-coffee time (X05), plus one-tap drinks on M. */
export default function CaffeineWidget({ size, dayKey }: WidgetProps) {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const now = useClock()
  const day = useCaffeineDay(dayKey, now)
  const quick = size === 'S' ? [] : (day?.drinks.slice(0, 3) ?? [])

  async function add(drinkId: string) {
    const drink = day?.drinks.find((d) => d.id === drinkId)
    if (!drink) return
    const r = await addCaffeine(db, drink, { source: 'widget', dailyLimitMg: day?.limit })
    const note = r.notes[0]
    toast(note ? t(`notes.${note}`) : t('added', { name: drink.name, mg: r.mg }), { action: { label: tc('common.undo'), onPress: () => void r.undo() } })
  }

  return (
    <WidgetCard family="sand" icon={Coffee} title={t('title')} to="/m/caffeine" size={size}>
      <div className="flex flex-1 flex-col justify-between gap-2">
        <p className="flex flex-wrap items-baseline gap-x-1.5">
          <span className="whitespace-nowrap font-display text-num-display-m text-ink">{t('mg', { value: day?.total ?? 0 })}</span>
          <span className="whitespace-nowrap text-footnote text-ink-2">{t('ofLimit', { limit: day?.limit ?? 400 })}</span>
        </p>
        {day && (
          <p className="text-footnote text-ink-2">
            {now > day.cutoff ? t('cutoffPassed', { time: formatTime(day.cutoff) }) : t('cutoff', { time: formatTime(day.cutoff) })}
          </p>
        )}
        {quick.length > 0 && (
          <div className="flex gap-2">
            {quick.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => void add(d.id)}
                className="flex h-10 min-w-0 flex-1 items-center justify-center gap-1 rounded-full bg-surface px-2 text-subhead font-semibold text-sand-ink transition-transform duration-base ease-spring active:scale-95"
              >
                <Plus aria-hidden size={ICON_SIZE.s} strokeWidth={2.5} className="shrink-0" />
                <span className="truncate">{d.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </WidgetCard>
  )
}
