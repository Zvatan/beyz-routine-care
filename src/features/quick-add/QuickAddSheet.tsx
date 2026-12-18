import { Sparkles } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { getModule } from '../../core/modules/registry'
import type { ModuleId } from '../../core/modules/types'
import { Sheet } from '../../design/components/Sheet'
import { cx } from '../../design/cx'
import { FAMILY } from '../../design/family'
import { ICON_SIZE, ICON_STROKE } from '../../design/icon'
import { MODULE_ICONS } from '../../design/moduleIcons'

/** Each example sentence wears the colour and icon of the module it will be saved to. */
const EXAMPLES = ['water', 'sleep', 'caffeine', 'mood', 'planner'] as const satisfies readonly ModuleId[]

/**
 * Until natural-language entry lands (F1-12): show what it will understand, in the user's own words,
 * instead of an empty box that does nothing.
 */
export function QuickAddSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  return (
    <Sheet open={open} onClose={onClose} title={t('quickAdd.title')}>
      <div className="flex flex-col gap-5">
        <p className="text-callout text-ink-2">{t('quickAdd.intro')}</p>
        <section aria-labelledby="qa-examples" className="flex flex-col gap-2.5">
          <h3 id="qa-examples" className="text-headline text-ink">
            {t('quickAdd.examplesTitle')}
          </h3>
          <ul className="flex flex-wrap gap-2">
            {EXAMPLES.map((id) => {
              const mod = getModule(id)
              const Icon = MODULE_ICONS[mod.icon]
              return (
                <li
                  key={id}
                  className={cx(
                    'flex items-center gap-2 rounded-full py-2 ps-3 pe-4 text-subhead',
                    FAMILY[mod.family].fillBg,
                    FAMILY[mod.family].inkText,
                  )}
                >
                  <Icon aria-hidden size={ICON_SIZE.s} strokeWidth={ICON_STROKE} className="shrink-0" />
                  {t(`quickAdd.examples.${id}`)}
                </li>
              )
            })}
          </ul>
        </section>
        <p className="flex items-center gap-2 text-footnote text-ink-2">
          <Sparkles aria-hidden size={ICON_SIZE.s} strokeWidth={ICON_STROKE} className="shrink-0 text-accent" />
          {t('quickAdd.comingSoon')}
        </p>
      </div>
    </Sheet>
  )
}
