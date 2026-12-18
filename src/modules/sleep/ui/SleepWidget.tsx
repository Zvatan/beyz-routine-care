import { useLiveQuery } from 'dexie-react-hooks'
import { Moon, Sunrise } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import { formatDuration, formatTime } from '../../../core/i18n/format'
import type { WidgetProps } from '../../../core/modules/types'
import { toast } from '../../../design/components/toast'
import { WidgetCard } from '../../../design/components/WidgetCard'
import { ICON_SIZE } from '../../../design/icon'
import { ongoing, sessionsOfDay, startSleep, wakeUp } from '../data/repo'
import { sleepDurationMin } from '../domain/sleep'
import { NS } from '../i18n'

/** Last night at a glance, with the live "Uyuyorum / Uyandım" button (PRD M08). */
export default function SleepWidget({ size, dayKey }: WidgetProps) {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const data = useLiveQuery(async () => {
    const [sessions, live] = await Promise.all([sessionsOfDay(db, dayKey), ongoing(db)])
    return { night: sessions.filter((s) => s.type === 'night' && s.end !== null).at(-1), live }
  }, [dayKey])
  const minutes = data?.night ? sleepDurationMin(data.night) : null

  async function toggle() {
    if (data?.live) {
      const done = await wakeUp(db)
      if (done) toast(t('ended', { duration: formatDuration(sleepDurationMin(done.session) ?? 0) }), { action: { label: tc('common.undo'), onPress: () => void done.undo() } })
    } else {
      const { undo } = await startSleep(db)
      toast(t('started'), { action: { label: tc('common.undo'), onPress: () => void undo() } })
    }
  }

  return (
    <WidgetCard family="lavender" icon={Moon} title={t('title')} to="/m/sleep" size={size}>
      <div className="flex flex-1 flex-col justify-between gap-2">
        {data?.live ? (
          <p className="text-subhead font-semibold text-lavender-ink">{t('sleepingSince', { time: formatTime(data.live.start) })}</p>
        ) : minutes !== null && data?.night ? (
          <div className="flex flex-col">
            <span className="font-display text-num-display-m text-ink">{formatDuration(minutes)}</span>
            <span className="text-footnote text-ink-2 tabular">
              {t('range', { start: formatTime(data.night.start), end: formatTime(data.night.end ?? data.night.start) })}
            </span>
          </div>
        ) : (
          <p className="text-footnote text-ink-2">{t('noNight')}</p>
        )}
        <button
          type="button"
          onClick={() => void toggle()}
          className="flex h-10 items-center justify-center gap-1.5 rounded-full bg-surface text-subhead font-semibold text-lavender-ink transition-transform duration-base ease-spring active:scale-95"
        >
          {data?.live ? <Sunrise aria-hidden size={ICON_SIZE.s} strokeWidth={2.25} /> : <Moon aria-hidden size={ICON_SIZE.s} strokeWidth={2.25} />}
          {data?.live ? t('wakeUp') : t('startSleep')}
        </button>
      </div>
    </WidgetCard>
  )
}
