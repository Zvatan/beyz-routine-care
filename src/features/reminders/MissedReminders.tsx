import { BellRing } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { db } from '../../core/db/db'
import { formatTime } from '../../core/i18n/format'
import { setReminderState } from '../../core/reminders/engine'
import { ListGroup } from '../../design/components/ListGroup'
import { ICON_SIZE, ICON_STROKE } from '../../design/icon'
import { useOpenReminder } from './useOpenReminder'
import type { Reminders } from './useReminders'

/** "Kaçırılanlar" on Today: reminders whose moment passed while the app was closed or quiet. Never auto-marked. */
export function MissedReminders({ reminders }: { reminders: Reminders | undefined }) {
  const { t } = useTranslation()
  const open = useOpenReminder()
  if (!reminders?.missed.length) return null
  return (
    <ListGroup header={t('reminders.missedTitle')}>
      {reminders.missed.map(({ occurrence: o, at }) => (
        <li key={o.id} className="list-row flex min-h-14 items-center gap-3 ps-4">
          <BellRing aria-hidden size={ICON_SIZE.m} strokeWidth={ICON_STROKE} className="shrink-0 text-ink-3" />
          <button type="button" onClick={() => open(o)} className="flex min-w-0 flex-1 flex-col py-2.5 text-start">
            <span className="truncate text-body text-ink">{reminders.hideContent ? t('reminders.banner.generic') : o.title}</span>
            <span className="text-footnote text-ink-3 tabular">{formatTime(at)}</span>
          </button>
          <button type="button" onClick={() => void setReminderState(db, o, 'dismissed')} className="h-11 shrink-0 px-4 text-subhead font-semibold text-accent">
            {t('reminders.missedDismiss')}
          </button>
        </li>
      ))}
    </ListGroup>
  )
}
