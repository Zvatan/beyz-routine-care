import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { trUpper } from '../../core/i18n/text'
import { Button } from './Button'
import { Sheet } from './Sheet'

interface ConfirmSheetProps {
  open: boolean
  onClose: () => void
  onConfirm: () => void | Promise<void>
  title: string
  body: string
  confirmLabel: string
  destructive?: boolean
  /** Require typing this word before confirming (e.g. "SİL" for delete-all — DESIGN_SYSTEM §7) */
  typeToConfirm?: string
}

/** Action-sheet style confirmation for irreversible or wide-reaching actions. */
export function ConfirmSheet({ open, onClose, ...rest }: ConfirmSheetProps) {
  return (
    <Sheet open={open} onClose={onClose} title={rest.title}>
      {/* Remounted per open, so the typed word and busy state start fresh */}
      <ConfirmBody onClose={onClose} {...rest} />
    </Sheet>
  )
}

function ConfirmBody({ onClose, onConfirm, body, confirmLabel, destructive, typeToConfirm }: Omit<ConfirmSheetProps, 'open' | 'title'>) {
  const { t } = useTranslation()
  const inputId = useId()
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  // Turkish upper-casing so "sil" and "SİL" both match "SİL"
  const ready = !typeToConfirm || trUpper(typed.trim()) === typeToConfirm

  async function confirm() {
    setBusy(true)
    try {
      await onConfirm()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-callout text-ink-2">{body}</p>
      {typeToConfirm && (
        <div className="flex flex-col gap-1.5">
          <label htmlFor={inputId} className="text-footnote text-ink-3">
            {t('deleteAll.typeToConfirm', { word: typeToConfirm })}
          </label>
          <input
            id={inputId}
            value={typed}
            onChange={(e) => setTyped(e.currentTarget.value)}
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            className="h-11 rounded-sm bg-surface-2 px-3 text-ink"
          />
        </div>
      )}
      <div className="flex flex-col gap-2">
        <Button
          variant={destructive ? 'destructive' : 'primary'}
          size="full"
          disabled={!ready || busy}
          onClick={() => void confirm()}
        >
          {confirmLabel}
        </Button>
        <Button variant="secondary" size="full" onClick={onClose} disabled={busy}>
          {t('common.cancel')}
        </Button>
      </div>
    </div>
  )
}
