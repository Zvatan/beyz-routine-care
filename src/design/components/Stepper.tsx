import { Minus, Plus } from 'lucide-react'
import { cx } from '../cx'
import { ICON_SIZE } from '../icon'

interface StepperProps {
  label: string
  value: number
  onChange: (value: number) => void
  step: number
  min: number
  max: number
  /** Formats the value in the middle, e.g. 250 → "250 ml" */
  format: (value: number) => string
  decrementLabel: string
  incrementLabel: string
  className?: string
}

/** −/+ stepper (DESIGN_SYSTEM §7). The value is announced through `aria-valuetext`. */
export function Stepper({ label, value, onChange, step, min, max, format, decrementLabel, incrementLabel, className }: StepperProps) {
  const clamp = (v: number) => Math.min(max, Math.max(min, v))
  const button =
    'flex size-11 items-center justify-center rounded-full bg-surface-2 text-ink transition-transform duration-base ease-spring active:scale-92 disabled:opacity-40'
  return (
    <div
      role="spinbutton"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuetext={format(value)}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowUp' || e.key === 'ArrowRight') onChange(clamp(value + step))
        else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') onChange(clamp(value - step))
        else return
        e.preventDefault()
      }}
      className={cx('flex items-center justify-between gap-3 rounded-full', className)}
    >
      <button type="button" tabIndex={-1} aria-label={decrementLabel} disabled={value <= min} onClick={() => onChange(clamp(value - step))} className={button}>
        <Minus aria-hidden size={ICON_SIZE.m} strokeWidth={2.5} />
      </button>
      <span className="font-display text-title-2 tabular text-ink">{format(value)}</span>
      <button type="button" tabIndex={-1} aria-label={incrementLabel} disabled={value >= max} onClick={() => onChange(clamp(value + step))} className={button}>
        <Plus aria-hidden size={ICON_SIZE.m} strokeWidth={2.5} />
      </button>
    </div>
  )
}
