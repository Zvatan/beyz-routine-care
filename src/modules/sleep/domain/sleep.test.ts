import { describe, expect, it } from 'vitest'
import { parseDayKey } from '../../../core/time'
import {
  attributeSleepDay,
  averageNightMin,
  checkSleep,
  circularMean,
  circularStdMin,
  clockDistance,
  nightMinutesByDay,
  rangeFromClock,
  sleepDurationMin,
  sleepMidpoint,
  socialJetlagMin,
} from './sleep'

const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m).getTime()
const DAY_START = 240

describe('duration and day (PRD M08 acceptance)', () => {
  const night = { type: 'night' as const, start: at(17, 23, 40), end: at(18, 7, 10), awakenings: [] }

  it('23:40 → 07:10 is 7 h 30 min on the wake-up day; a 00:30–00:50 awakening makes it 7 h 10 min', () => {
    expect(sleepDurationMin(night)).toBe(450)
    expect(attributeSleepDay(night, DAY_START)).toBe('2026-12-18')
    expect(sleepDurationMin({ ...night, awakenings: [{ start: at(18, 0, 30), end: at(18, 0, 50) }] })).toBe(430)
  })

  it('clips awakenings to the session and handles ongoing or inverted sessions', () => {
    expect(sleepDurationMin({ ...night, awakenings: [{ start: at(17, 23, 0), end: at(17, 23, 50) }] })).toBe(440)
    expect(sleepDurationMin({ ...night, end: null })).toBeNull()
    expect(sleepDurationMin({ ...night, end: night.start - 1 })).toBe(0)
  })

  it('puts a nap on its own day and an ongoing night on its start day', () => {
    expect(attributeSleepDay({ type: 'nap', start: at(18, 14, 0), end: at(18, 14, 40) }, DAY_START)).toBe('2026-12-18')
    expect(attributeSleepDay({ type: 'night', start: at(17, 23, 0), end: null }, DAY_START)).toBe('2026-12-17')
  })

  it('builds absolute times from clock times, pushing an earlier wake time to the next day', () => {
    const r = rangeFromClock(parseDayKey('2026-12-18'), 23 * 60 + 40, 7 * 60 + 10)
    expect(r).toEqual({ start: at(17, 23, 40), end: at(18, 7, 10) })
    const late = rangeFromClock(parseDayKey('2026-12-18'), 1 * 60, 9 * 60)
    expect(late).toEqual({ start: at(18, 1, 0), end: at(18, 9, 0) })
  })
})

describe('checkSleep', () => {
  const now = at(18, 12)
  it('rejects inverted, over-long and overlapping sessions', () => {
    expect(checkSleep({ type: 'night', start: at(18, 8), end: at(18, 7), awakenings: [] }, [], now).errors).toEqual(['endBeforeStart'])
    expect(checkSleep({ type: 'night', start: at(16, 18), end: at(17, 11), awakenings: [] }, [], now).errors).toEqual(['tooLong'])
    const existing = [{ type: 'night' as const, start: at(17, 23), end: at(18, 7), awakenings: [] }]
    expect(checkSleep({ type: 'nap', start: at(18, 6), end: at(18, 8), awakenings: [] }, existing, now).errors).toEqual(['overlap'])
    expect(checkSleep({ type: 'nap', start: at(18, 7), end: at(18, 8), awakenings: [] }, existing, now).errors).toEqual([])
  })

  it('asks before saving a night over 14 h or a nap over 4 h', () => {
    expect(checkSleep({ type: 'night', start: at(17, 20), end: at(18, 11), awakenings: [] }, [], now).confirm).toEqual(['longNight'])
    expect(checkSleep({ type: 'nap', start: at(18, 6), end: at(18, 11), awakenings: [] }, [], now).confirm).toEqual(['longNap'])
  })

  it('treats a session still running as lasting until now', () => {
    const running = [{ type: 'night' as const, start: at(18, 10), end: null, awakenings: [] }]
    expect(checkSleep({ type: 'nap', start: at(18, 11), end: at(18, 11, 30), awakenings: [] }, running, now).errors).toEqual(['overlap'])
  })
})

describe('regularity and social jetlag', () => {
  it('averages clock times around midnight', () => {
    expect(circularMean([23 * 60 + 50, 10])).toBeCloseTo(0, 5)
    expect(circularMean([60, 180])).toBeCloseTo(120, 5)
    expect(circularMean([])).toBeNull()
    expect(circularMean([0, 720])).toBeNull()
    expect(clockDistance(23 * 60 + 30, 30)).toBe(60)
  })

  it('measures spread in minutes', () => {
    expect(circularStdMin([180, 180, 180])).toBeCloseTo(0, 5)
    const spread = circularStdMin([150, 210])
    expect(spread).toBeGreaterThan(25)
    expect(spread).toBeLessThan(35)
    expect(circularStdMin([180])).toBeNull()
  })

  it('finds the midpoint of a night across midnight', () => {
    expect(sleepMidpoint({ start: at(17, 23, 0), end: at(18, 7, 0) })).toBe(180)
    expect(sleepMidpoint({ start: at(17, 23, 0), end: null })).toBeNull()
  })

  it('compares free-day and work-day midpoints once both have two nights', () => {
    /** Bedtime before midnight starts on the previous day, after midnight on the wake-up day. */
    const night = (wakeDay: number, bedH: number, wakeH: number) => ({
      type: 'night' as const,
      start: at(bedH >= 12 ? wakeDay - 1 : wakeDay, bedH),
      end: at(wakeDay, wakeH),
      dayKey: parseDayKey(`2026-12-${String(wakeDay).padStart(2, '0')}`),
      awakenings: [],
    })
    // 14–17 Dec are Mon–Thu (work nights, midpoint 03:00); 19–20 Dec Sat–Sun (free nights 01:00–11:00, midpoint 06:00)
    const work = [night(14, 23, 7), night(15, 23, 7), night(16, 23, 7)]
    const free = [night(19, 1, 11), night(20, 1, 11)]
    const workDays = [1, 2, 3, 4, 5]
    expect(socialJetlagMin([...work, ...free], workDays)).toBe(180)
    expect(socialJetlagMin(work, workDays)).toBeNull()
    expect(averageNightMin(work)).toBe(480)
    expect(averageNightMin([])).toBeNull()
    expect(nightMinutesByDay([...work, { ...work[0]!, type: 'nap' as const }]).get(parseDayKey('2026-12-14'))).toBe(480)
  })
})
