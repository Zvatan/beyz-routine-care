import { useTranslation } from 'react-i18next'
import { cx } from '../cx'
import { useDelayedFlag } from './useDelayedFlag'

/** Rounded placeholder blocks with a slow opacity pulse (static under reduced motion). */
export function Skeleton({ lines = 3, className }: { lines?: number; className?: string }) {
  const { t } = useTranslation()
  const shown = useDelayedFlag()
  if (!shown) return null
  return (
    <div role="status" aria-label={t('a11y.loading')} className={cx('flex flex-col gap-3', className)}>
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} className={cx('h-4 animate-skeleton rounded-xs bg-surface-2', i === lines - 1 && 'w-2/3')} />
      ))}
    </div>
  )
}
