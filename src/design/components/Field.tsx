import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { ChevronDown } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cx } from '../cx'
import { ICON_SIZE, ICON_STROKE } from '../icon'

const control = 'w-full rounded-sm bg-surface-2 px-3 text-ink placeholder:text-ink-2 transition-shadow duration-fast'

interface FieldProps {
  label: string
  hint?: ReactNode
  children: (id: string) => ReactNode
}

/** Label + control + optional hint (inputs keep ≥ 16 px text so iOS does not zoom, DESIGN_SYSTEM §3.2). */
export function Field({ label, hint, children }: FieldProps) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-footnote font-semibold text-ink-2">
        {label}
      </label>
      {children(id)}
      {hint && <p className="text-footnote text-ink-3">{hint}</p>}
    </div>
  )
}

export function TextInput({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...rest} className={cx(control, 'h-11', className)} />
}

/** Native select (the iOS wheel picker) styled like the text fields, with its own chevron. */
export function SelectInput({ className, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className="relative flex">
      <select {...rest} className={cx(control, 'h-11 appearance-none pe-10', className)} />
      <ChevronDown aria-hidden size={ICON_SIZE.m} strokeWidth={ICON_STROKE} className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2 text-ink-2" />
    </span>
  )
}

export function TextArea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={3} {...rest} className={cx(control, 'min-h-22 py-2.5 leading-snug', className)} />
}

const pad = (n: number) => String(n).padStart(2, '0')
const MIN = 60_000

interface TimeFieldProps {
  label: string
  /** epoch ms; the calendar date is kept when the clock time changes */
  value: number
  onChange: (at: number) => void
  /** Quick choices relative to now (DESIGN_SYSTEM §7 "Tarih / saat") */
  presets?: boolean
  /** Allow moments after now (plans); logs default to never landing in the future */
  allowFuture?: boolean
}

/** Native iOS time wheel + "Şimdi / 15 dk önce / 1 sa önce" presets. */
export function TimeField({ label, value, onChange, presets = true, allowFuture = false }: TimeFieldProps) {
  const { t } = useTranslation()
  const d = new Date(value)
  const choices = [
    { label: t('time.now'), minutes: 0 },
    { label: t('time.minutesAgo', { value: 15 }), minutes: 15 },
    { label: t('time.hoursAgo', { value: 1 }), minutes: 60 },
  ]
  return (
    <Field label={label}>
      {(id) => (
        <div className="flex flex-col gap-2">
          <input
            id={id}
            type="time"
            value={`${pad(d.getHours())}:${pad(d.getMinutes())}`}
            onChange={(e) => {
              const [h, m] = e.currentTarget.value.split(':').map(Number)
              if (h === undefined || m === undefined || Number.isNaN(h) || Number.isNaN(m)) return
              const next = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m).getTime()
              onChange(allowFuture ? next : Math.min(next, Date.now()))
            }}
            className={cx(control, 'h-11 tabular')}
          />
          {presets && (
            <div className="flex flex-wrap gap-2">
              {choices.map((c) => (
                <button
                  key={c.minutes}
                  type="button"
                  onClick={() => onChange(Math.floor((Date.now() - c.minutes * MIN) / MIN) * MIN)}
                  className="h-8 rounded-full bg-surface-2 px-3 text-subhead text-ink-2 transition-colors duration-fast active:bg-hairline"
                >
                  {c.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </Field>
  )
}
