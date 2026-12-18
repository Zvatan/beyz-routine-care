import { Check } from 'lucide-react'
import type { ColorFamily } from '../../core/db/types'
import { cx } from '../cx'
import { FAMILY } from '../family'
import { ICON_SIZE } from '../icon'

interface ChipGroupProps<T extends string> {
  label: string
  options: readonly { value: T; label: string }[]
  selected: readonly T[]
  onChange: (next: T[]) => void
  family: ColorFamily
}

/** Multi-select pills (DESIGN_SYSTEM §7 "Çip"): a selected chip also shows a check — never colour alone. */
export function ChipGroup<T extends string>({ label, options, selected, onChange, family }: ChipGroupProps<T>) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = selected.includes(o.value)
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on ? selected.filter((v) => v !== o.value) : [...selected, o.value])}
            className={cx(
              'relative flex h-9 items-center gap-1.5 rounded-full px-3.5 text-subhead transition-colors duration-base',
              'before:absolute before:-inset-y-1 before:inset-x-0',
              on ? cx(FAMILY[family].fillBg, FAMILY[family].inkText, 'font-semibold') : 'bg-surface-2 text-ink-2',
            )}
          >
            {on && <Check aria-hidden size={ICON_SIZE.s} strokeWidth={2.5} />}
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
