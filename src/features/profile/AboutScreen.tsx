import { useLiveQuery } from 'dexie-react-hooks'
import { useTranslation } from 'react-i18next'
import { db } from '../../core/db/db'
import { formatDateTime } from '../../core/i18n/format'
import { Button } from '../../design/components/Button'
import { ListGroup, ListRow } from '../../design/components/ListGroup'
import { Page } from '../../design/components/Page'

export function AboutScreen() {
  const { t } = useTranslation()
  const errors = useLiveQuery(() => db.errorLog.orderBy('seq').reverse().limit(50).toArray(), [])

  return (
    <Page title={t('about.title')} variant="sub" backLabel={t('profile.title')} backTo="/profile">
      <ListGroup>
        <ListRow title={t('about.version')} value={__APP_VERSION__} />
      </ListGroup>
      <ListGroup header={t('about.privacy')}>
        <li className="px-4 py-3 text-callout text-ink-2">{t('about.privacyBody')}</li>
      </ListGroup>
      <ListGroup header={t('about.errorLog')} footer={t('about.errorLogNote')}>
        {errors?.length ? (
          errors.map((e) => (
            <li key={e.seq} className="list-row px-4 py-2.5">
              <p className="text-footnote text-ink-3">{formatDateTime(e.at)}</p>
              <p className="text-subhead break-words text-ink">{e.message}</p>
            </li>
          ))
        ) : (
          <li className="px-4 py-3 text-callout text-ink-3">{t('about.errorLogEmpty')}</li>
        )}
      </ListGroup>
      {!!errors?.length && (
        <Button variant="secondary" size="full" onClick={() => void db.errorLog.clear()}>
          {t('about.errorLogClear')}
        </Button>
      )}
    </Page>
  )
}
