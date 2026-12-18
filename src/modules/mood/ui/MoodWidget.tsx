import { useLiveQuery } from 'dexie-react-hooks'
import { FaceSlightlySmiling } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import { formatNumber } from '../../../core/i18n/format'
import type { WidgetProps } from '../../../core/modules/types'
import { toast } from '../../../design/components/toast'
import { WidgetCard } from '../../../design/components/WidgetCard'
import { cx } from '../../../design/cx'
import { addMood, dayAverages, dayEntries } from '../data/repo'
import { NS } from '../i18n'
import { level, MOOD_ICONS } from './options'

/** Two taps (PRD M10 acceptance): open Today, tap a face — saved, with undo. */
export default function MoodWidget({ size, dayKey }: WidgetProps) {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const avg = useLiveQuery(async () => dayAverages(await dayEntries(db, dayKey)), [dayKey])

  async function log(mood: number) {
    const { undo } = await addMood(db, { mood, emotions: [], contexts: [] }, 'widget')
    toast(t('savedValue', { label: t(`moods.${level(mood)}`) }), { action: { label: tc('common.undo'), onPress: () => void undo() } })
  }

  return (
    <WidgetCard family="sun" icon={FaceSlightlySmiling} title={t('short')} to="/m/mood" size={size}>
      <div className="flex flex-1 flex-col justify-between gap-2">
        <p className="text-footnote text-ink-2">
          {avg?.mood != null ? `${t('todayAverage')}: ${t(`moods.${level(avg.mood)}`)} (${formatNumber(avg.mood)})` : t('howAreYou')}
        </p>
        <div role="group" aria-label={t('howAreYou')} className={cx('grid grid-cols-5', size === 'S' ? 'gap-0.5' : 'gap-2')}>
          {MOOD_ICONS.map((Icon, i) => (
            <button
              key={i}
              type="button"
              aria-label={t(`moods.${level(i + 1)}`)}
              onClick={() => void log(i + 1)}
              className="flex aspect-square items-center justify-center rounded-full bg-surface text-sun-ink transition-transform duration-base ease-spring active:scale-90"
            >
              <Icon aria-hidden size={size === 'S' ? 20 : 26} strokeWidth={2} />
            </button>
          ))}
        </div>
      </div>
    </WidgetCard>
  )
}
