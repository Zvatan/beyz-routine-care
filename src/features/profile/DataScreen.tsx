import { useLiveQuery } from 'dexie-react-hooks'
import { FileDown, FileUp, HardDrive, ShieldCheck, Trash } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { deleteAllData } from '../../core/backup/backup'
import { db } from '../../core/db/db'
import { getMeta } from '../../core/db/repo'
import { formatBytes, formatDateTime } from '../../core/i18n/format'
import { getStorageStatus, type StorageStatus } from '../../core/pwa/storage'
import { ConfirmSheet } from '../../design/components/ConfirmSheet'
import { ListGroup, ListRow } from '../../design/components/ListGroup'
import { Page } from '../../design/components/Page'
import { restartApp } from '../../app/restart'
import { CreateBackupSheet, RestoreBackupSheet } from './BackupSheets'

type OpenSheet = 'backup' | 'restore' | 'deleteAll' | null

/** Profile → Data (PRD §12, F0-18): encrypted backup, restore, storage usage, delete everything. */
export function DataScreen() {
  const { t } = useTranslation()
  const [sheet, setSheet] = useState<OpenSheet>(null)
  const [storage, setStorage] = useState<StorageStatus | null>(null)
  const lastBackupAt = useLiveQuery(() => getMeta(db, 'lastBackupAt'), [])

  useEffect(() => {
    let alive = true
    void getStorageStatus().then((s) => alive && setStorage(s))
    return () => {
      alive = false
    }
  }, [lastBackupAt])

  const close = () => setSheet(null)

  return (
    <Page title={t('data.title')} variant="sub" backLabel={t('profile.title')} backTo="/profile">
      <p className="text-callout text-ink-2">{t('data.localOnly')}</p>

      <ListGroup header={t('data.sections.backup')}>
        <ListRow
          title={t('data.lastBackup')}
          value={typeof lastBackupAt === 'number' ? formatDateTime(lastBackupAt) : t('data.never')}
        />
        <ListRow icon={FileDown} family="sky" title={t('data.backupNow')} onClick={() => setSheet('backup')} />
        <ListRow icon={FileUp} family="sky" title={t('data.restore')} onClick={() => setSheet('restore')} />
      </ListGroup>

      <ListGroup header={t('data.sections.storage')} footer={t('data.persistNote')}>
        <ListRow
          icon={HardDrive}
          family="neutral"
          title={t('data.storageUsed')}
          value={storage?.usage != null ? formatBytes(storage.usage) : t('data.storageUnknown')}
        />
        <ListRow
          icon={ShieldCheck}
          family="sage"
          title={t('data.persistence')}
          value={
            storage?.persisted == null
              ? t('data.storageUnknown')
              : storage.persisted
                ? t('data.persistGranted')
                : t('data.persistDenied')
          }
        />
      </ListGroup>

      <ListGroup header={t('data.sections.danger')}>
        <ListRow icon={Trash} family="rose" title={t('data.deleteAll')} destructive onClick={() => setSheet('deleteAll')} />
      </ListGroup>

      <CreateBackupSheet open={sheet === 'backup'} onClose={close} />
      <RestoreBackupSheet open={sheet === 'restore'} onClose={close} />
      <ConfirmSheet
        open={sheet === 'deleteAll'}
        onClose={close}
        title={t('deleteAll.title')}
        body={t('deleteAll.body')}
        confirmLabel={t('deleteAll.action')}
        destructive
        typeToConfirm={t('deleteAll.confirmWord')}
        onConfirm={async () => {
          await deleteAllData(db)
          // The database is gone; reload so it is recreated empty and onboarding can start over.
          restartApp()
        }}
      />
    </Page>
  )
}
