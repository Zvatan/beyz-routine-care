import { Check, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { isStandalone } from '../../core/pwa/platform'
import { SectionTitle } from '../../design/components/SectionTitle'
import { cx } from '../../design/cx'
import { ICON_SIZE, ICON_STROKE } from '../../design/icon'

/** "Başlarken": install, choose modules, first backup — until all three are done. */
export function SetupCard({ hasModules, hasBackup }: { hasModules: boolean; hasBackup: boolean }) {
  const { t } = useTranslation()
  const [standalone] = useState(() => isStandalone())
  const steps = [
    { key: 'install', to: '/install', title: t('today.setupInstall'), hint: t('today.setupInstallHint'), done: standalone },
    { key: 'modules', to: '/profile/modules', title: t('today.setupModules'), hint: t('today.setupModulesHint'), done: hasModules },
    { key: 'backup', to: '/profile/data', title: t('today.setupBackup'), hint: t('today.setupBackupHint'), done: hasBackup },
  ]
  const doneCount = steps.filter((s) => s.done).length
  if (doneCount === steps.length) return null

  return (
    <section aria-labelledby="setup" className="flex flex-col gap-1 rounded-lg bg-lavender-fill px-2 pt-4 pb-2">
      <div className="flex items-center justify-between gap-3 px-3 pb-1">
        <SectionTitle id="setup" className="px-0">
          {t('today.setupTitle')}
        </SectionTitle>
        <span
          aria-label={t('today.setupProgressLabel', { done: doneCount, total: steps.length })}
          className="rounded-full bg-surface px-3 py-1 font-rounded text-footnote font-semibold tabular text-lavender-ink"
        >
          {t('today.setupProgress', { done: doneCount, total: steps.length })}
        </span>
      </div>
      <ol className="flex flex-col">
        {steps.map((s, i) => (
          <li key={s.key}>
            <Link to={s.to} className="flex items-center gap-3 rounded-md px-3 py-3 transition-colors duration-fast active:bg-ink/5">
              <span
                aria-hidden
                className={cx(
                  'flex size-9 shrink-0 items-center justify-center rounded-full font-display text-headline',
                  s.done ? 'bg-sage-pop text-on-pop' : 'bg-surface text-ink',
                )}
              >
                {s.done ? <Check size={ICON_SIZE.m} strokeWidth={2.75} /> : i + 1}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className={cx('text-headline', s.done ? 'text-ink-2 line-through' : 'text-ink')}>{s.title}</span>
                <span className="text-footnote text-ink-2">{s.done ? t('today.stepDone') : s.hint}</span>
              </span>
              <ChevronRight aria-hidden size={ICON_SIZE.m} strokeWidth={ICON_STROKE} className="shrink-0 text-lavender-ink" />
            </Link>
          </li>
        ))}
      </ol>
    </section>
  )
}
