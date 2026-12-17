import { Sparkles } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Sheet } from '../../design/components/Sheet'
import { ICON_SIZE, ICON_STROKE } from '../../design/icon'

/**
 * Until natural-language entry lands (F1-12): show what it will understand, in the user's own words,
 * instead of an empty box that does nothing.
 */
export function QuickAddSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  const examples = t('quickAdd.examples', { returnObjects: true }) as string[]
  return (
    <Sheet open={open} onClose={onClose} title={t('quickAdd.title')}>
      <div className="flex flex-col gap-5">
        <p className="text-callout text-ink-2">{t('quickAdd.intro')}</p>
        <section aria-labelledby="qa-examples" className="flex flex-col gap-2">
          <h3 id="qa-examples" className="text-footnote text-ink-3">
            {t('quickAdd.examplesTitle')}
          </h3>
          <ul className="flex flex-wrap gap-2">
            {examples.map((e) => (
              <li key={e} className="rounded-full bg-lavender-fill px-3.5 py-2 text-subhead text-lavender-ink">
                {e}
              </li>
            ))}
          </ul>
        </section>
        <p className="flex items-center gap-2 text-footnote text-ink-3">
          <Sparkles aria-hidden size={ICON_SIZE.s} strokeWidth={ICON_STROKE} className="shrink-0" />
          {t('quickAdd.comingSoon')}
        </p>
      </div>
    </Sheet>
  )
}
