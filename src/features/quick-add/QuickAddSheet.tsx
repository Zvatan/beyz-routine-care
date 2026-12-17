import { Sparkles } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { EmptyState } from '../../design/components/EmptyState'
import { Sheet } from '../../design/components/Sheet'

/** Phase 0 placeholder; natural-language entry and quick actions arrive in Phase 1 (F1-12). */
export function QuickAddSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  return (
    <Sheet open={open} onClose={onClose} title={t('quickAdd.title')}>
      <EmptyState icon={Sparkles} family="lavender" body={t('quickAdd.comingSoon')} />
    </Sheet>
  )
}
