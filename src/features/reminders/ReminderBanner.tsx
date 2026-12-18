import { Bell, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { db } from '../../core/db/db'
import { setReminderState } from '../../core/reminders/engine'
import { toast } from '../../design/components/toast'
import { ICON_SIZE, ICON_STROKE } from '../../design/icon'
import { useOpenReminder } from './useOpenReminder'
import { useReminders } from './useReminders'

/**
 * Top banner for the reminder that is due now (ARCHITECTURE §13). With "İçeriği gizle" on it only says that there is a
 * reminder; the specific text appears in the app. Shown only while the app is open.
 */
export function ReminderBanner() {
  const { t } = useTranslation()
  const reminders = useReminders()
  const open = useOpenReminder()
  const current = reminders?.due[0]
  if (!current) return null
  const o = current.occurrence

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-40 flex justify-center px-3 pt-[calc(env(safe-area-inset-top)+8px)]">
      <section
        role="status"
        aria-live="polite"
        className="material pointer-events-auto flex w-full max-w-md flex-col gap-2 rounded-lg border border-hairline p-3 shadow-bar"
      >
        <div className="flex items-start gap-3">
          <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-fill">
            <Bell size={ICON_SIZE.m} strokeWidth={ICON_STROKE} className="text-accent" />
          </span>
          <p className="min-w-0 flex-1 pt-1.5 text-headline text-ink">{reminders.hideContent ? t('reminders.banner.generic') : o.title}</p>
          <button
            type="button"
            aria-label={t('reminders.banner.dismiss')}
            onClick={() => void setReminderState(db, o, 'dismissed')}
            className="-m-1 flex size-11 shrink-0 items-center justify-center rounded-full text-ink-3"
          >
            <X aria-hidden size={ICON_SIZE.m} strokeWidth={ICON_STROKE} />
          </button>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => open(o)} className="h-10 flex-1 rounded-full bg-accent text-subhead font-semibold text-on-accent">
            {t('reminders.banner.open')}
          </button>
          <button
            type="button"
            onClick={() => {
              void setReminderState(db, o, 'snoozed')
              toast(t('reminders.banner.snoozed'))
            }}
            className="h-10 flex-1 rounded-full bg-surface-2 text-subhead font-semibold text-ink"
          >
            {t('reminders.banner.snooze')}
          </button>
        </div>
      </section>
    </div>
  )
}
