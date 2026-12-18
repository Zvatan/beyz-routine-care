import type { InputHTMLAttributes } from 'react'
import { cx } from '../cx'

/** Safari 17.4+ renders `<input type="checkbox" switch>` as a native iOS switch (DESIGN_SYSTEM §7). */
const supportsNativeSwitch =
  typeof HTMLInputElement !== 'undefined' && 'switch' in HTMLInputElement.prototype

export interface ToggleProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange' | 'role'> {
  checked: boolean
  onChange: (checked: boolean) => void
}

/**
 * On/off switch. Native switch where supported; elsewhere a checkbox styled to look the same
 * (`.toggle-fallback` in design/base.css). Accent colour is sage-mid.
 */
export function Toggle({ checked, onChange, className, ...rest }: ToggleProps) {
  // `switch` is not in React's attribute types yet; an empty string renders it as a boolean attribute.
  const switchAttr = { switch: '' } as Record<string, string>
  return (
    <input
      type="checkbox"
      role="switch"
      {...switchAttr}
      checked={checked}
      aria-checked={checked}
      onChange={(e) => onChange(e.currentTarget.checked)}
      className={cx('toggle shrink-0', !supportsNativeSwitch && 'toggle-fallback', className)}
      {...rest}
    />
  )
}
