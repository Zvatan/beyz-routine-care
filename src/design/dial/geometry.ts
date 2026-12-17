/** Ritim Kadranı geometry (DESIGN_SYSTEM §6.1): 24 h = 360°, 00:00 at the top, clockwise. Pure, tested. */

export const MINUTES_PER_DAY = 1440

/** Clock minutes → degrees clockwise from 12 o'clock. */
export const minutesToDegrees = (minutes: number) => (((minutes % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY) * 0.25

/** Point on a circle around (c, c) for an angle measured clockwise from the top. */
export function polar(c: number, r: number, degrees: number): { x: number; y: number } {
  const rad = (degrees * Math.PI) / 180
  return { x: c + r * Math.sin(rad), y: c - r * Math.cos(rad) }
}

/** Share of the user's day already behind them, counting from the day start (default 04:00). 0…1 */
export function dayElapsed(clockMinutes: number, dayStartMinutes: number): number {
  return (((clockMinutes - dayStartMinutes) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY / MINUTES_PER_DAY
}

/** Whether hour mark `hour` (0–23) lies in the elapsed part of the day. */
export function isHourElapsed(hour: number, clockMinutes: number, dayStartMinutes: number): boolean {
  return dayElapsed(hour * 60, dayStartMinutes) <= dayElapsed(clockMinutes, dayStartMinutes)
}

/** SVG arc path along a circle, clockwise from `fromMin` to `toMin` (clock minutes, wraps past midnight). */
export function arcPath(c: number, r: number, fromMin: number, toMin: number): string {
  const span = (((toMin - fromMin) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY
  const a = polar(c, r, minutesToDegrees(fromMin))
  const b = polar(c, r, minutesToDegrees(fromMin + span))
  const large = span * 0.25 > 180 ? 1 : 0
  return `M ${a.x.toFixed(2)} ${a.y.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${b.x.toFixed(2)} ${b.y.toFixed(2)}`
}
