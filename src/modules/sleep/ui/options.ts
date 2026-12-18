import { FaceAngry, FaceGrinning, FaceNeutral, FaceSlightlyFrowning, FaceSlightlySmiling } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { NS } from '../i18n'

export const TAGS = ['lateScreen', 'caffeine', 'alcohol', 'stress', 'exercise', 'noise', 'heat', 'sick'] as const
const QUALITY_ICONS = [FaceAngry, FaceSlightlyFrowning, FaceNeutral, FaceSlightlySmiling, FaceGrinning] as const

/** Sleep quality 1–5 with a face and a word each (never colour alone). */
export function useQualityOptions() {
  const { t } = useTranslation(NS)
  return QUALITY_ICONS.map((icon, i) => ({ value: i + 1, icon, label: t(`qualities.${(i + 1) as 1 | 2 | 3 | 4 | 5}`) }))
}
