import {
  BatteryFull,
  BatteryLow,
  BatteryMedium,
  BatteryWarning,
  FaceAngry,
  FaceGrinning,
  FaceNeutral,
  FaceSlightlyFrowning,
  FaceSlightlySmiling,
  Zap,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { NS } from '../i18n'

export const MOOD_ICONS = [FaceAngry, FaceSlightlyFrowning, FaceNeutral, FaceSlightlySmiling, FaceGrinning] as const
const ENERGY_ICONS = [BatteryWarning, BatteryLow, BatteryMedium, BatteryFull, Zap] as const

export const EMOTIONS = ['calm', 'happy', 'grateful', 'motivated', 'excited', 'anxious', 'tense', 'sad', 'tired', 'irritable'] as const
export const CONTEXTS = ['work', 'school', 'sport', 'social', 'family', 'nature', 'screen', 'home'] as const

type Level = '1' | '2' | '3' | '4' | '5'
export const level = (n: number) => String(Math.min(5, Math.max(1, Math.round(n)))) as Level

/** Mood and energy 1–5: an icon and a word each (PRD M10 — never colour alone, no clinical scale). */
export function useScaleOptions() {
  const { t } = useTranslation(NS)
  return {
    mood: MOOD_ICONS.map((icon, i) => ({ value: i + 1, icon, label: t(`moods.${level(i + 1)}`) })),
    energy: ENERGY_ICONS.map((icon, i) => ({ value: i + 1, icon, label: t(`energies.${level(i + 1)}`) })),
  }
}
