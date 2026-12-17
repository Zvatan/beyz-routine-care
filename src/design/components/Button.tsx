import type { LucideIcon } from 'lucide-react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cx } from '../cx'
import { ICON_SIZE, ICON_STROKE } from '../icon'

type Variant = 'primary' | 'secondary' | 'text' | 'destructive'
type Size = 'full' | 'regular' | 'chip'

const VARIANT: Record<Variant, string> = {
  primary: 'bg-lavender-ink text-on-accent',
  secondary: 'bg-surface-2 text-ink',
  text: 'bg-transparent text-lavender-ink',
  destructive: 'bg-danger text-on-accent',
}

// DESIGN_SYSTEM §7: heights 50 (full width) / 44 / 32 (chip, hit area extended to 44)
const SIZE: Record<Size, string> = {
  full: 'h-12.5 w-full px-5 text-headline rounded-sm',
  regular: 'h-11 px-4 text-headline rounded-sm',
  chip: 'h-8 px-3 text-subhead rounded-full before:absolute before:-inset-y-1.5 before:inset-x-0',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  icon?: LucideIcon
  children: ReactNode
}

export function Button({
  variant = 'primary',
  size = 'regular',
  icon: Icon,
  className,
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(
        'relative inline-flex shrink-0 select-none items-center justify-center gap-2 font-semibold',
        'transition-transform duration-fast ease-standard active:scale-97',
        'disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100',
        VARIANT[variant],
        SIZE[size],
        className,
      )}
      {...rest}
    >
      {Icon && <Icon aria-hidden size={size === 'chip' ? ICON_SIZE.s : ICON_SIZE.m} strokeWidth={ICON_STROKE} />}
      {children}
    </button>
  )
}

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  icon: LucideIcon
  /** Accessible name — required, icon buttons have no visible text (DESIGN_SYSTEM §12). */
  label: string
  tone?: 'ink' | 'accent' | 'muted'
}

const TONE = { ink: 'text-ink', accent: 'text-lavender-ink', muted: 'text-ink-3' } as const

/** 44 × 44 hit area around a 24 px icon. */
export function IconButton({ icon: Icon, label, tone = 'accent', className, type = 'button', ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      className={cx(
        'inline-flex size-11 shrink-0 items-center justify-center rounded-full',
        'transition-transform duration-fast ease-standard active:scale-97 disabled:opacity-40',
        TONE[tone],
        className,
      )}
      {...rest}
    >
      <Icon aria-hidden size={ICON_SIZE.l} strokeWidth={ICON_STROKE} />
    </button>
  )
}
