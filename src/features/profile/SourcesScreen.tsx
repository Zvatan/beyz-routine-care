import { useTranslation } from 'react-i18next'
import { Page } from '../../design/components/Page'
import SOURCES from './sources.tr.json'

/** Kaynaklar (PRD §17): every number in the app points to one of these codes. Plain text — nothing is fetched. */
export function SourcesScreen() {
  const { t } = useTranslation()
  return (
    <Page title={t('sources.title')} variant="sub" backLabel={t('profile.title')} backTo="/profile">
      <p className="px-1 text-callout text-ink-2">{t('sources.intro')}</p>
      <ol className="list-group overflow-hidden rounded-md bg-surface">
        {SOURCES.map((s) => (
          <li key={s.code} className="list-row flex gap-3 px-4 py-3">
            <span className="w-11 shrink-0 font-rounded text-subhead font-semibold tabular text-sand-ink">{s.code}</span>
            <span className="flex min-w-0 flex-col gap-1">
              <span className="text-subhead text-ink">{s.citation}</span>
              <span className="text-footnote text-ink-2">
                {t('sources.use')}: {s.use}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </Page>
  )
}
