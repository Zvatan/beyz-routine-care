import { X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { db } from '../../core/db/db'
import { updateProfile, updateSettings } from '../../core/db/repo'
import type { ActivityLevel, Gender, SpecialStatus } from '../../core/db/types'
import { useSettings } from '../../core/hooks/useToday'
import { formatClock } from '../../core/time'
import { Button } from '../../design/components/Button'
import { ChipGroup } from '../../design/components/ChipGroup'
import { Field, SelectInput, TextInput } from '../../design/components/Field'
import { SegmentedControl } from '../../design/components/SegmentedControl'
import { ICON_SIZE, ICON_STROKE } from '../../design/icon'
import { GOAL_IDS, type ProfileView } from './profileData'

const GENDERS: Gender[] = ['female', 'male', 'other', 'unspecified']
const ACTIVITIES: ActivityLevel[] = ['sedentary', 'light', 'moderate', 'high']
const SPECIALS: SpecialStatus[] = ['none', 'pregnant', 'breastfeeding']
/** Day start choices (PRD M01 step 5): midnight to 06:00 */
const DAY_STARTS = [0, 60, 120, 180, 240, 300, 360]
/** Weekdays Monday first; values are JS weekday numbers (0 = Sunday) */
const WEEK = [1, 2, 3, 4, 5, 6, 0]

const card = 'flex flex-col gap-4 rounded-md bg-surface p-4'

export function NameField({ profile }: { profile: ProfileView }) {
  const { t } = useTranslation()
  const [value, setValue] = useState(profile.displayName ?? '')
  return (
    <Field label={t('me.name')}>
      {(id) => (
        <TextInput
          id={id}
          value={value}
          maxLength={40}
          autoComplete="given-name"
          placeholder={t('me.namePlaceholder')}
          onChange={(e) => setValue(e.currentTarget.value)}
          onBlur={() => void updateProfile(db, { displayName: value.trim() || undefined })}
        />
      )}
    </Field>
  )
}

export function BasicsFields({ profile }: { profile: ProfileView }) {
  const { t } = useTranslation()
  const [height, setHeight] = useState(profile.heightCm ? String(profile.heightCm) : '')
  return (
    <div className={card}>
      <Field label={t('me.birthDate')}>
        {(id) => <TextInput id={id} type="date" value={profile.birthDate ?? ''} onChange={(e) => void updateProfile(db, { birthDate: (e.currentTarget.value || undefined) as ProfileView['birthDate'] })} />}
      </Field>
      <Field label={t('me.gender')} hint={t('me.genderNote')}>
        {(id) => (
          <SelectInput id={id} value={profile.gender ?? ''} onChange={(e) => void updateProfile(db, { gender: (e.currentTarget.value || undefined) as Gender | undefined })}>
            <option value="">—</option>
            {GENDERS.map((g) => (
              <option key={g} value={g}>
                {t(`me.genders.${g}`)}
              </option>
            ))}
          </SelectInput>
        )}
      </Field>
      <Field label={t('me.height')}>
        {(id) => (
          <TextInput
            id={id}
            inputMode="numeric"
            value={height}
            maxLength={3}
            onChange={(e) => setHeight(e.currentTarget.value.replace(/\D/g, ''))}
            onBlur={() => {
              const cm = Number(height)
              void updateProfile(db, { heightCm: cm >= 100 && cm <= 250 ? cm : undefined })
              if (!(cm >= 100 && cm <= 250)) setHeight('')
            }}
            className="tabular"
          />
        )}
      </Field>
      <div className="flex flex-col gap-1.5">
        <span className="text-footnote font-semibold text-ink-2">{t('me.activity')}</span>
        <SegmentedControl<ActivityLevel>
          label={t('me.activity')}
          value={profile.activityLevel ?? 'light'}
          onChange={(activityLevel) => void updateProfile(db, { activityLevel })}
          options={ACTIVITIES.map((a) => ({ value: a, label: t(`me.activities.${a}`) }))}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-footnote font-semibold text-ink-2">{t('me.special')}</span>
        <SegmentedControl<SpecialStatus>
          label={t('me.special')}
          value={profile.specialStatus}
          onChange={(specialStatus) => void updateProfile(db, { specialStatus })}
          options={SPECIALS.map((s) => ({ value: s, label: t(`me.specials.${s}`) }))}
        />
        <p className="text-footnote text-ink-3">{t('me.specialNote')}</p>
      </div>
    </div>
  )
}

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

export function RhythmFields({ profile }: { profile: ProfileView }) {
  const { t } = useTranslation()
  const settings = useSettings()
  const weekdays = t('calendar.weekdaysShort', { returnObjects: true }) as string[]
  const sleep = profile.usualSleep ?? { bedtime: '23:00', wake: '07:00' }
  const work = profile.work === 'irregular' ? null : (profile.work ?? { days: [1, 2, 3, 4, 5], start: '09:00', end: '18:00' })
  const regular = profile.work !== 'irregular'

  return (
    <div className={card}>
      <div className="grid grid-cols-2 gap-3">
        <TimeInput label={t('me.bedtime')} value={sleep.bedtime} onChange={(bedtime) => void updateProfile(db, { usualSleep: { ...sleep, bedtime } })} />
        <TimeInput label={t('me.wake')} value={sleep.wake} onChange={(wake) => void updateProfile(db, { usualSleep: { ...sleep, wake } })} />
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-footnote font-semibold text-ink-2">{t('me.work')}</span>
        <SegmentedControl<'regular' | 'irregular'>
          label={t('me.work')}
          value={regular ? 'regular' : 'irregular'}
          onChange={(v) => void updateProfile(db, { work: v === 'irregular' ? 'irregular' : { days: [1, 2, 3, 4, 5], start: '09:00', end: '18:00' } })}
          options={[
            { value: 'regular', label: t('me.workRegular') },
            { value: 'irregular', label: t('me.workIrregular') },
          ]}
        />
      </div>
      {work && (
        <>
          <ChipGroup
            label={t('me.workDays')}
            options={WEEK.map((d, i) => ({ value: String(d), label: weekdays[i] ?? String(d) }))}
            selected={work.days.map(String)}
            onChange={(days) => void updateProfile(db, { work: { ...work, days: days.map(Number).sort() } })}
            family="sky"
          />
          <div className="grid grid-cols-2 gap-3">
            <TimeInput label={t('me.workStart')} value={work.start} onChange={(start) => void updateProfile(db, { work: { ...work, start } })} />
            <TimeInput label={t('me.workEnd')} value={work.end} onChange={(end) => void updateProfile(db, { work: { ...work, end } })} />
          </div>
        </>
      )}
      <Field label={t('me.dayStart')} hint={t('me.dayStartNote')}>
        {(id) => (
          <SelectInput id={id} value={settings.dayStartMinutes} onChange={(e) => void updateSettings(db, { dayStartMinutes: Number(e.currentTarget.value) })} className="tabular">
            {DAY_STARTS.map((m) => (
              <option key={m} value={m}>
                {formatClock(m)}
              </option>
            ))}
          </SelectInput>
        )}
      </Field>
    </div>
  )
}

export function GoalsField({ profile }: { profile: ProfileView }) {
  const { t } = useTranslation()
  const [custom, setCustom] = useState('')
  const known = new Set<string>(GOAL_IDS)
  const own = profile.personalGoals.filter((g) => !known.has(g))
  const set = (personalGoals: string[]) => void updateProfile(db, { personalGoals })

  return (
    <div className={card}>
      <ChipGroup
        label={t('me.goals')}
        options={GOAL_IDS.map((g) => ({ value: g, label: t(`me.goalOptions.${g}`) }))}
        selected={profile.personalGoals.filter((g) => known.has(g))}
        onChange={(picked) => set([...picked, ...own])}
        family="rose"
      />
      {own.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {own.map((g) => (
            <li key={g} className="flex h-9 items-center gap-1 rounded-full bg-rose-fill ps-3 pe-1 text-subhead text-rose-ink">
              {g}
              <button type="button" aria-label={t('me.goalRemove', { goal: g })} onClick={() => set(profile.personalGoals.filter((x) => x !== g))} className="flex size-8 items-center justify-center rounded-full">
                <X aria-hidden size={ICON_SIZE.s} strokeWidth={ICON_STROKE} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          const goal = custom.trim().slice(0, 60)
          if (goal && !profile.personalGoals.includes(goal)) set([...profile.personalGoals, goal])
          setCustom('')
        }}
      >
        <div className="flex-1">
          <Field label={t('me.goalCustom')}>{(id) => <TextInput id={id} value={custom} maxLength={60} onChange={(e) => setCustom(e.currentTarget.value)} />}</Field>
        </div>
        <Button type="submit" variant="secondary" disabled={!custom.trim()}>
          {t('me.goalAdd')}
        </Button>
      </form>
    </div>
  )
}
