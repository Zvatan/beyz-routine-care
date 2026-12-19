import type { CycleBand, DayMark } from '../../core/modules/types'
import { diffDays, type DayKey } from '../../core/time'
import type { CyclePrediction } from './domain/cycle'
import { tw as t } from './i18n'

/** The dial's outer band (DESIGN_SYSTEM §6.1): progress through the cycle, the fertile window and the predicted start. */
export function cycleBand(p: CyclePrediction): CycleBand | undefined {
  if (p.status !== 'ok' || !p.currentStart || !p.cycleDay || !p.nextPeriod) return undefined
  const start = p.currentStart
  const share = (day: DayKey, end = false) => Math.max(0, Math.min(1, (diffDays(start, day) + (end ? 1 : 0)) / p.cycleLength))
  return {
    progress: Math.min(1, p.cycleDay / p.cycleLength),
    ...(p.fertile ? { fertile: [share(p.fertile.from), share(p.fertile.to, true)] as const } : {}),
    predicted: [share(p.nextPeriod.from), share(p.nextPeriod.to, true)] as const,
    late: p.phase === 'late',
  }
}

/** Screen-reader words for a day mark (DESIGN_SYSTEM §2.6 "Ekran okuyucu"). */
export function markLabel(mark: Pick<DayMark, 'tone' | 'marker'>): string {
  return [mark.tone ? t(`a11y.${mark.tone}`) : null, mark.marker ? t(`a11y.${mark.marker}`) : null].filter(Boolean).join(', ')
}
