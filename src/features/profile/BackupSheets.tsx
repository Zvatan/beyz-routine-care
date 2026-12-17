import { FileDown, FileUp, KeyRound } from 'lucide-react'
import { useId, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import {
  BackupError,
  MIN_PASSWORD_LENGTH,
  createBackupFile,
  decryptBackup,
  parseEnvelope,
  restoreSnapshot,
  type BackupEnvelope,
  type BackupPayload,
} from '../../core/backup/backup'
import { shareOrDownload } from '../../core/backup/share'
import { db } from '../../core/db/db'
import { formatDateTime, formatNumber } from '../../core/i18n/format'
import { Button } from '../../design/components/Button'
import { Sheet } from '../../design/components/Sheet'
import { toast } from '../../design/components/toast'
import { ICON_SIZE, ICON_STROKE } from '../../design/icon'
import { reportError } from '../../app/errorReporting'
import { restartApp } from '../../app/restart'

function PasswordField({
  label,
  value,
  onChange,
  autoComplete,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  autoComplete: 'new-password' | 'current-password'
}) {
  const id = useId()
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-footnote text-ink-3">
        {label}
      </label>
      <input
        id={id}
        type="password"
        value={value}
        onChange={(e) => onChange(e.currentTarget.value)}
        autoComplete={autoComplete}
        className="h-11 rounded-sm bg-surface-2 px-3 text-ink"
      />
    </div>
  )
}

function ErrorText({ children }: { children: string | null }) {
  return (
    <p role="alert" className="min-h-5 text-footnote text-danger">
      {children}
    </p>
  )
}

// ---------------- Create ----------------

export function CreateBackupSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  return (
    <Sheet open={open} onClose={onClose} title={t('backup.createTitle')}>
      <CreateBackupBody onDone={onClose} />
    </Sheet>
  )
}

function CreateBackupBody({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [file, setFile] = useState<File | null>(null)

  async function create(e: FormEvent) {
    e.preventDefault()
    if (password.length < MIN_PASSWORD_LENGTH) return setError(t('backup.passwordTooShort', { min: MIN_PASSWORD_LENGTH }))
    if (password !== confirm) return setError(t('backup.passwordMismatch'))
    setError(null)
    setBusy(true)
    try {
      setFile(await createBackupFile(db, password))
    } catch (err) {
      reportError(err, 'backup.create')
      setError(t('errors.boundaryBody'))
    } finally {
      setBusy(false)
    }
  }

  // Sharing happens on its own tap: iOS only opens the share sheet from a fresh user gesture,
  // and key derivation takes longer than that gesture stays valid.
  async function save(f: File) {
    const result = await shareOrDownload(f, t('backup.shareTitle'))
    if (result !== 'cancelled') {
      toast(t('backup.created'))
      onDone()
    }
  }

  if (file) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-callout text-ink-2">{t('backup.saveHint')}</p>
        <p className="truncate rounded-sm bg-surface-2 px-3 py-2.5 text-subhead text-ink">{file.name}</p>
        <Button size="full" icon={FileDown} onClick={() => void save(file)}>
          {t('backup.saveFile')}
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={(e) => void create(e)} className="flex flex-col gap-4">
      <p className="flex gap-2 rounded-md bg-sand-fill px-3 py-2.5 text-subhead text-sand-ink">
        <KeyRound aria-hidden size={ICON_SIZE.m} strokeWidth={ICON_STROKE} className="mt-px shrink-0" />
        {t('backup.passwordHint')}
      </p>
      <PasswordField label={t('backup.passwordLabel')} value={password} onChange={setPassword} autoComplete="new-password" />
      <PasswordField label={t('backup.passwordConfirmLabel')} value={confirm} onChange={setConfirm} autoComplete="new-password" />
      <ErrorText>{error}</ErrorText>
      <Button type="submit" size="full" disabled={busy || !password}>
        {busy ? t('backup.creating') : t('backup.create')}
      </Button>
    </form>
  )
}

// ---------------- Restore ----------------

export function RestoreBackupSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  return (
    <Sheet open={open} onClose={onClose} title={t('backup.restoreTitle')}>
      <RestoreBody />
    </Sheet>
  )
}

type RestoreStep =
  | { kind: 'file' }
  | { kind: 'password'; envelope: BackupEnvelope }
  | { kind: 'preview'; payload: BackupPayload }

function errorMessageKey(err: unknown) {
  if (err instanceof BackupError) {
    if (err.code === 'wrongPassword') return 'backup.wrongPassword' as const
    if (err.code === 'tooNew') return 'backup.tooNew' as const
  }
  return 'backup.fileInvalid' as const
}

function RestoreBody() {
  const { t } = useTranslation()
  const fileInput = useRef<HTMLInputElement>(null)
  const [step, setStep] = useState<RestoreStep>({ kind: 'file' })
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function onFile(file: File | undefined) {
    if (!file) return
    setError(null)
    try {
      setStep({ kind: 'password', envelope: parseEnvelope(await file.text()) })
    } catch (err) {
      setError(t(errorMessageKey(err)))
    }
  }

  async function open(e: FormEvent, envelope: BackupEnvelope) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      setStep({ kind: 'preview', payload: await decryptBackup(envelope, password) })
    } catch (err) {
      setError(t(errorMessageKey(err)))
    } finally {
      setBusy(false)
    }
  }

  async function replaceAll(payload: BackupPayload) {
    setBusy(true)
    try {
      await restoreSnapshot(db, payload)
      toast(t('backup.restoredReloading'))
      // Fresh start so every screen and cache reads the restored data
      setTimeout(restartApp, 600)
    } catch (err) {
      reportError(err, 'backup.restore')
      setError(t('errors.boundaryBody'))
      setBusy(false)
    }
  }

  if (step.kind === 'file') {
    return (
      <div className="flex flex-col gap-4">
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => void onFile(e.currentTarget.files?.[0])}
        />
        <Button size="full" icon={FileUp} onClick={() => fileInput.current?.click()}>
          {t('backup.chooseFile')}
        </Button>
        <ErrorText>{error}</ErrorText>
      </div>
    )
  }

  if (step.kind === 'password') {
    return (
      <form onSubmit={(e) => void open(e, step.envelope)} className="flex flex-col gap-4">
        <PasswordField label={t('backup.passwordLabel')} value={password} onChange={setPassword} autoComplete="current-password" />
        <ErrorText>{error}</ErrorText>
        <Button type="submit" size="full" disabled={busy || !password}>
          {busy ? t('backup.decrypting') : t('backup.decrypt')}
        </Button>
      </form>
    )
  }

  const total = Object.values(step.payload.counts).reduce((a, b) => a + b, 0)
  return (
    <div className="flex flex-col gap-4">
      <dl className="flex flex-col overflow-hidden rounded-md bg-surface-2">
        <div className="flex justify-between gap-3 px-4 py-3">
          <dt className="text-body text-ink-2">{t('backup.previewCreatedAt')}</dt>
          <dd className="text-body text-ink">{formatDateTime(step.payload.createdAt)}</dd>
        </div>
        <div className="flex justify-between gap-3 border-t border-hairline px-4 py-3">
          <dt className="text-body text-ink-2">{t('backup.previewRecords')}</dt>
          <dd className="text-body text-ink">{t('backup.previewTotal', { value: formatNumber(total, 0) })}</dd>
        </div>
      </dl>
      <p className="text-callout text-ink-2">{t('backup.replaceWarning')}</p>
      <ErrorText>{error}</ErrorText>
      <Button variant="destructive" size="full" disabled={busy} onClick={() => void replaceAll(step.payload)}>
        {busy ? t('backup.restoring') : t('backup.replaceAll')}
      </Button>
    </div>
  )
}
