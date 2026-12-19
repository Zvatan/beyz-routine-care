import type { RecurrenceRule } from '../../../core/db/types'
import { formatDayLong, formatDayMonth, formatWeekday, weekdayOptions } from '../../../core/i18n/format'
import { i18n } from '../../../core/i18n/i18n'
import { addDays, dayKeyToDate, diffDays, type DayKey } from '../../../core/time'
import { tw } from '../i18n'

/** "Bugün", "Yarın", "Dün", a weekday within the coming week, else "21 Aralık". */
export function dayLabel(dayKey: DayKey, today: DayKey): string {
  const diff = diffDays(today, dayKey)
  if (diff === 0) return i18n.t('time.today')
  if (diff === 1) return i18n.t('time.tomorrow')
  if (diff === -1) return i18n.t('time.yesterday')
  const date = dayKeyToDate(dayKey)
  return diff > 1 && diff < 7 ? formatWeekday(date) : formatDayMonth(date)
}

/** A day heading for grouped lists: "Yarın · 20 Aralık Pazar" reads as just the long date after tomorrow. */
export function dayHeading(dayKey: DayKey, today: DayKey): string {
  const diff = diffDays(today, dayKey)
  return diff === 1 ? `${i18n.t('time.tomorrow')}, ${formatDayLong(dayKeyToDate(dayKey))}` : formatDayLong(dayKeyToDate(dayKey))
}

/** "Her gün", "Her hafta: Pzt, Çar", "Her ayın 31. günü", "Her yıl 19 Aralık", "3 günde bir"… */
export function recurrenceSummary(rule: RecurrenceRule): string {
  let text: string
  switch (rule.type) {
    case 'daily':
      text = tw('repeat.summary.daily')
      break
    case 'weekdays': {
      const chosen = new Set(rule.days ?? [])
      text = tw('repeat.summary.weekdays', {
        days: weekdayOptions()
          .filter((o) => chosen.has(o.value))
          .map((o) => o.label)
          .join(', '),
      })
      break
    }
    case 'monthDay':
      text = tw('repeat.summary.monthDay', {
        day: rule.monthDay ?? dayKeyToDate(rule.anchorDayKey).getDate(),
      })
      break
    case 'yearly':
      text = tw('repeat.summary.yearly', {
        date: formatDayMonth(dayKeyToDate(rule.anchorDayKey)),
      })
      break
    case 'everyNDays':
      text = tw('repeat.summary.everyNDays', { count: rule.n ?? 1 })
      break
    case 'afterCompletion':
      text = tw('repeat.summary.afterCompletion', { count: rule.n ?? 1 })
      break
    case 'cyclic':
      text = tw('repeat.summary.daily')
      break
  }
  return rule.until ? `${text}, ${tw('repeat.summary.until', { date: formatDayMonth(dayKeyToDate(rule.until)) })}` : text
}

/** Date choices of the editor: today, tomorrow, next Monday. */
export function quickDates(today: DayKey): { key: 'today' | 'tomorrow' | 'nextWeek'; dayKey: DayKey }[] {
  const toMonday = (8 - dayKeyToDate(today).getDay()) % 7 || 7
  return [
    { key: 'today', dayKey: today },
    { key: 'tomorrow', dayKey: addDays(today, 1) },
    { key: 'nextWeek', dayKey: addDays(today, toMonday) },
  ]
}
