import type { HabitRecord } from '../../../core/db/types'
import { weekdayOptions } from '../../../core/i18n/format'
import { tw } from '../i18n'

/** "Her gün", "Pzt, Çar, Cum", "Haftada 3 kez"… */
export function frequencyText(f: HabitRecord['frequency']): string {
  switch (f.type) {
    case 'weekdays':
      return tw('frequencySummary.weekdays', {
        days: weekdayOptions()
          .filter((o) => (f.days ?? []).includes(o.value))
          .map((o) => o.label)
          .join(', '),
      })
    case 'timesPerWeek':
    case 'timesPerMonth':
      return tw(`frequencySummary.${f.type}`, { count: f.times ?? 1 })
    case 'everyNDays':
      return tw('frequencySummary.everyNDays', { count: f.n ?? 1 })
    default:
      return tw('frequencySummary.daily')
  }
}
