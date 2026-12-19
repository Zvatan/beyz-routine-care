import { i18n, LOCALE } from './i18n'

const numberFormats = new Map<number, Intl.NumberFormat>()

function numberFormat(maxFractionDigits: number): Intl.NumberFormat {
  let f = numberFormats.get(maxFractionDigits)
  if (!f) {
    f = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: maxFractionDigits })
    numberFormats.set(maxFractionDigits, f)
  }
  return f
}

/** 1250 → "1.250", 62.4 → "62,4" */
export const formatNumber = (value: number, maxFractionDigits = 1) => numberFormat(maxFractionDigits).format(value)

/** 1250 → "1.250 ml" */
export const formatMl = (ml: number) => i18n.t('units.ml', { value: formatNumber(Math.round(ml), 0) })

/** 1200 → "1,2 L" (Intl would write a lower-case "l") */
export const formatLiters = (ml: number, maxFractionDigits = 1) =>
  i18n.t('units.liter', { value: formatNumber(ml / 1000, maxFractionDigits) })

/** Below 1 L as ml, from 1 L as litres: 800 → "800 ml", 1250 → "1,3 L" */
export const formatVolume = (ml: number) => (Math.abs(ml) < 1000 ? formatMl(ml) : formatLiters(ml))

export const formatKg = (kg: number) => i18n.t('units.kg', { value: formatNumber(kg, 1) })

/** 0.85 → "%85" */
export const formatPercent = (ratio: number, maxFractionDigits = 0) =>
  new Intl.NumberFormat(LOCALE, { style: 'percent', maximumFractionDigits: maxFractionDigits }).format(ratio)

/** 450 → "7 sa 30 dk", 45 → "45 dk", 120 → "2 sa" (Intl.DurationFormat adds trailing dots) */
export function formatDuration(totalMinutes: number): string {
  const m = Math.max(0, Math.round(totalMinutes))
  const hours = Math.floor(m / 60)
  const minutes = m % 60
  if (hours === 0) return i18n.t('units.minutes', { value: minutes })
  if (minutes === 0) return i18n.t('units.hours', { value: hours })
  return i18n.t('units.hoursMinutes', { hours, minutes })
}

// Intl gives the Turkish forms directly (and costs nothing in the bundle, unlike date-fns `format`).
const dayLong = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'long', weekday: 'long' })
const dateFull = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'long', year: 'numeric' })
const time = new Intl.DateTimeFormat(LOCALE, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })

const dayMonth = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'long' })
const weekdayLong = new Intl.DateTimeFormat(LOCALE, { weekday: 'long' })

/** "17 Aralık" */
export const formatDayMonth = (date: Date | number) => dayMonth.format(date)

/** "Perşembe" */
export const formatWeekday = (date: Date | number) => weekdayLong.format(date)

/** "17 Aralık Perşembe" */
export const formatDayLong = (date: Date | number) => dayLong.format(date)

/** "17 Aralık 2026" */
export const formatDateFull = (date: Date | number) => dateFull.format(date)

/** "14:30" */
export const formatTime = (date: Date | number) => time.format(date)

/** "17 Aralık 2026 14:30" */
export const formatDateTime = (date: Date | number) => `${formatDateFull(date)} ${formatTime(date)}`

/** Storage sizes with decimal units: 1536000 → "1,5 MB" */
export function formatBytes(bytes: number): string {
  const units = ['bytes', 'kilobytes', 'megabytes', 'gigabytes'] as const
  let value = Math.max(0, bytes)
  let i = 0
  while (value >= 1000 && i < units.length - 1) {
    value /= 1000
    i++
  }
  return i18n.t(`units.${units[i] ?? 'bytes'}`, { value: formatNumber(value, i === 0 ? 0 : 1) })
}

/** Monday-first short weekday names ("Pzt" …), each with its JS weekday number (0 = Sunday) as stored on records. */
export function weekdayOptions(): { value: number; label: string }[] {
  const names = i18n.t('calendar.weekdaysShort', { returnObjects: true }) as unknown as string[]
  return [1, 2, 3, 4, 5, 6, 0].map((value, i) => ({ value, label: names[i] ?? String(value) }))
}
