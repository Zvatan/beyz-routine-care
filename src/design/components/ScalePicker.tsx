import type { LucideIcon } from 'lucide-react'
import { useRef, type KeyboardEvent } from 'react'
import type { ColorFamily } from '../../core/db/types'
import { cx } from '../cx'
import { FAMILY } from '../family'
import { ICON_STROKE } from '../icon'

export interface ScaleOption {
  value: number
  label: string
  icon: LucideIcon
}

interface ScalePickerProps {
  /** Accessible name of the group, e.g. "Ruh hali" */
  label: string
  options: readonly ScaleOption[]
  value: number | null
  onChange: (value: number) => void
  family: ColorFamily
  size?: 'regular' | 'compact'
}

/**
 * 1–5 scale (DESIGN_SYSTEM §7): five large buttons, Lucide icon + text label — never colour alone. Selected: family
 * fill with an ink ring. Radio-group semantics with arrow keys.
 */
export function ScalePicker({ label, options, value, onChange, family, size = 'regular' }: ScalePickerProps) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const index = options.findIndex((o) => o.value === value)

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const delta = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!delta) return
    e.preventDefault()
    const next = (Math.max(0, index) + delta + options.length) % options.length
    const option = options[next]
    if (!option) return
    onChange(option.value)
    refs.current[next]?.focus()
  }

  return (
    <div role="radiogroup" aria-label={label} onKeyDown={onKeyDown} className="grid grid-cols-5 gap-1.5">
      {options.map((o, i) => {
        const selected = o.value === value
        const Icon = o.icon
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected || (index < 0 && i === 0) ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={cx(
              'flex flex-col items-center justify-center gap-1 rounded-md px-0.5 transition-[background-color,box-shadow,scale] duration-base ease-spring active:scale-95',
              size === 'regular' ? 'min-h-21 py-2' : 'min-h-16 py-1.5',
              selected ? cx(FAMILY[family].fillBg, 'ring-2 ring-current ring-inset', FAMILY[family].inkText) : 'bg-surface-2 text-ink-2',
            )}
          >
            <Icon aria-hidden size={size === 'regular' ? 28 : 24} strokeWidth={ICON_STROKE} />
            <span className={cx('text-center text-caption leading-tight', selected ? 'font-semibold' : '')}>{o.label}</span>
          </button>
        )
      })}
    </div>
  )
}
