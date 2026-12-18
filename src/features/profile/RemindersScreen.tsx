import { BellOff, ClipboardCheck, EyeOff, GlassWater, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { db } from '../../core/db/db'
import { updateSettings } from '../../core/db/repo'
import type { ReminderCategories } from '../../core/db/types'
import { useSettings } from '../../core/hooks/useToday'
import { useModuleLights } from '../../core/modules/lights'
import { Field, TextInput } from '../../design/components/Field'
import { ListGroup, ListRow } from '../../design/components/ListGroup'
import { Page } from '../../design/components/Page'
import { Toggle } from '../../design/components/Toggle'
import { ICON_SIZE, ICON_STROKE } from '../../design/icon'

/** Categories that have a reminder source so far, and the module that must be on for it (core: always). */
const SOURCES: { category: keyof ReminderCategories; icon: LucideIcon; module?: 'water' }[] = [
  { category: 'checkins', icon: ClipboardCheck },
  { category: 'water', icon: GlassWater, module: 'water' },
]

function TimeInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <Field label={label}>
      {(id) => (
        <TextInput
          id={id}
          type="time"
          value={value}
          onChange={(e) => {
            const v = e.currentTarget.value
            if (v) onChange(v)
          }}
          className="tabular"
        />
      )}
    </Field>
  )
}

/** Hatırlatmalar (PRD §10, M22): honest about when they appear; categories, quiet hours, hidden content, check-in windows. */
export function RemindersScreen() {
  const { t } = useTranslation()
  const settings = useSettings()
  const { enabled } = useModuleLights()
  const sources = SOURCES.filter((s) => !s.module || enabled.has(s.module))

  return (
    <Page title={t('reminders.title')} variant="sub" backLabel={t('profile.title')} backTo="/profile">
      <p className="flex gap-3 rounded-sm bg-sage-fill px-4 py-3 text-subhead text-sage-ink">
        <BellOff aria-hidden size={ICON_SIZE.m} strokeWidth={ICON_STROKE} className="mt-0.5 shrink-0" />
        {t('reminders.honestNote')}
      </p>

      <ListGroup header={t('reminders.categoriesTitle')} footer={t('reminders.categoriesHint')}>
        {sources.map(({ category, icon }) => (
          <ListRow
            key={category}
            icon={icon}
            family="sage"
            title={t(`reminders.categories.${category}`)}
            control={
              <Toggle
                checked={settings.reminderCategories[category]}
                onChange={(on) => void updateSettings(db, { reminderCategories: { ...settings.reminderCategories, [category]: on } })}
              />
            }
          />
        ))}
      </ListGroup>

      <ListGroup footer={t('reminders.hideContentHint')}>
        <ListRow
          icon={EyeOff}
          family="sage"
          title={t('reminders.hideContent')}
          control={<Toggle checked={settings.hideNotificationContent} onChange={(on) => void updateSettings(db, { hideNotificationContent: on })} />}
        />
      </ListGroup>

      <ListGroup header={t('reminders.quietTitle')} footer={t('reminders.quietHint')}>
        <li className="list-row grid grid-cols-2 gap-3 px-4 py-3">
          <TimeInput label={t('reminders.quietStart')} value={settings.quietHours.start} onChange={(start) => void updateSettings(db, { quietHours: { ...settings.quietHours, start } })} />
          <TimeInput label={t('reminders.quietEnd')} value={settings.quietHours.end} onChange={(end) => void updateSettings(db, { quietHours: { ...settings.quietHours, end } })} />
        </li>
      </ListGroup>

      <ListGroup header={t('reminders.checkinWindows')} footer={t('reminders.checkinWindowsHint')}>
        <li className="list-row grid grid-cols-2 gap-3 px-4 py-3">
          <TimeInput label={t('reminders.checkinMorningEnd')} value={settings.checkin.morningEnd} onChange={(morningEnd) => void updateSettings(db, { checkin: { ...settings.checkin, morningEnd } })} />
          <TimeInput label={t('reminders.checkinEveningStart')} value={settings.checkin.eveningStart} onChange={(eveningStart) => void updateSettings(db, { checkin: { ...settings.checkin, eveningStart } })} />
        </li>
      </ListGroup>
    </Page>
  )
}
