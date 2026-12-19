import { describe, expect, it } from 'vitest'
import { addDays, parseDayKey, type DayKey } from '../../../core/time'
import {
  completedCycles,
  dayMark,
  predictCycle,
  recencyWeightedMean,
  regularityLimit,
  sampleSd,
  symptomDays,
  type CycleConfig,
  type PeriodLike,
} from './cycle'

const k = (s: string) => parseDayKey(s)

/** Periods starting `lengths` days apart from 2026-06-01, each bleeding `bleed` days. */
function history(lengths: readonly number[], bleed = 5): PeriodLike[] {
  const out: PeriodLike[] = []
  let start = k('2026-06-01')
  for (const len of [...lengths, 0]) {
    out.push({ startDayKey: start, endDayKey: addDays(start, bleed - 1) })
    start = addDays(start, len)
  }
  return out
}

const regular28 = history([28, 27, 29, 28, 28, 28]) // last start 2026-11-16
const regular32 = history([32, 31, 32, 33, 32, 32]) // last start 2026-12-10
const irregular = history([24, 35, 28, 31, 26, 33]) // last start 2026-11-25

describe('cycle prediction — the six PRD M09 scenarios', () => {
  it('1. regular 28: weighted length 28, ±1 from the spread, fertile around day 11', () => {
    const p = predictCycle({ periods: regular28, config: {}, today: k('2026-11-26') })
    expect(p).toMatchObject({
      status: 'ok',
      source: 'history',
      cycleLength: 28,
      spread: 1,
      periodLength: 5,
      cycleDay: 11,
      phase: 'fertile',
      irregular: false,
      gentleNote: false,
    })
    expect(p.currentStart).toBe('2026-11-16')
    expect(p.nextPeriod).toEqual({ likely: '2026-12-14', from: '2026-12-13', to: '2026-12-15' })
    expect(p.ovulation).toEqual({ likely: '2026-11-30', from: '2026-11-27', to: '2026-12-03' })
    expect(p.fertile).toEqual({ from: '2026-11-22', to: '2026-12-04' })
    expect(predictCycle({ periods: regular28, config: {}, today: k('2026-11-18') }).phase).toBe('period')
    expect(predictCycle({ periods: regular28, config: {}, today: k('2026-11-20') }).phase).toBe('period')
    expect(predictCycle({ periods: regular28, config: {}, today: k('2026-11-21') }).phase).toBe('follicular')
    expect(predictCycle({ periods: regular28, config: {}, today: k('2026-12-10') }).phase).toBe('luteal')
    expect(predictCycle({ periods: regular28, config: {}, today: k('2026-12-16') }).phase).toBe('late')
  })

  it('2. regular 32: length 32, ±1; still in the follicular phase on day 10', () => {
    const p = predictCycle({ periods: regular32, config: {}, today: k('2026-12-19') })
    expect(p).toMatchObject({ cycleLength: 32, spread: 1, cycleDay: 10, phase: 'follicular' })
    expect(p.nextPeriod).toEqual({ likely: '2027-01-11', from: '2027-01-10', to: '2027-01-12' })
    expect(p.ovulation).toEqual({ likely: '2026-12-28', from: '2026-12-25', to: '2026-12-31' })
    expect(p.fertile).toEqual({ from: '2026-12-20', to: '2027-01-01' })
  })

  it('3. irregular 24–35: length 30, ±4 from the spread, flagged as varying (not a diagnosis)', () => {
    const p = predictCycle({ periods: irregular, config: {}, today: k('2026-12-19'), age: 30 })
    expect(p).toMatchObject({ cycleLength: 30, spread: 4, cycleDay: 25, phase: 'luteal', irregular: true, gentleNote: false })
    expect(p.nextPeriod).toEqual({ likely: '2026-12-25', from: '2026-12-21', to: '2026-12-29' })
    expect(p.ovulation).toEqual({ likely: '2026-12-11', from: '2026-12-05', to: '2026-12-17' })
    expect(p.fertile).toEqual({ from: '2026-11-30', to: '2026-12-18' })
  })

  it('4. a single cycle: onboarding averages and ±3 for "regular" (fewer than 3 cycles)', () => {
    const periods = [
      { startDayKey: k('2026-11-01'), endDayKey: k('2026-11-05') },
      { startDayKey: k('2026-11-30'), endDayKey: k('2026-12-04') },
    ]
    const config: CycleConfig = { avgCycleLength: 30, avgPeriodLength: 6, regularity: 'regular' }
    const p = predictCycle({ periods, config, today: k('2026-12-19') })
    expect(p).toMatchObject({ source: 'config', cycleLength: 30, spread: 3, periodLength: 6, cycleDay: 20, phase: 'fertile' })
    expect(p.nextPeriod).toEqual({ likely: '2026-12-30', from: '2026-12-27', to: '2027-01-02' })
    expect(p.fertile).toEqual({ from: '2026-12-06', to: '2026-12-22' })
    // Without onboarding answers the one cycle is used, with the wide ±7
    expect(predictCycle({ periods, config: {}, today: k('2026-12-19') })).toMatchObject({ source: 'history', cycleLength: 29, spread: 7 })
  })

  it('5. missing logs: an 84-day "cycle" is shown as a possible missed log and left out', () => {
    const periods = history([28, 84, 28, 28])
    const p = predictCycle({ periods, config: {}, today: k('2026-11-20') })
    expect(p.cycles.filter((c) => c.excluded)).toEqual([{ start: '2026-06-29', length: 84, periodLength: 5, excluded: true }])
    expect(p).toMatchObject({ source: 'history', cycleLength: 28, spread: 0, currentStart: '2026-11-16' })
    expect(p.nextPeriod).toEqual({ likely: '2026-12-14', from: '2026-12-14', to: '2026-12-14' })
    // A doubled log (10 days apart) is left out the same way
    expect(completedCycles(history([28, 10]))[1]).toMatchObject({ length: 10, excluded: true })
  })

  it('6. hormonal contraception: expected bleeding only — no ovulation, fertile window or phases', () => {
    const config: CycleConfig = { hormonalContraception: true }
    const p = predictCycle({ periods: regular28, config, today: k('2026-11-26') })
    expect(p).toMatchObject({ hormonal: true, ovulation: null, fertile: null, phase: null })
    expect(p.nextPeriod).toEqual({ likely: '2026-12-14', from: '2026-12-13', to: '2026-12-15' })
    expect(predictCycle({ periods: regular28, config, today: k('2026-11-18') }).phase).toBe('period')
  })
})

describe('cycle prediction — other rules', () => {
  it('pauses during pregnancy and stays empty with nothing to go on', () => {
    expect(predictCycle({ periods: regular28, config: {}, today: k('2026-11-26'), pregnant: true })).toMatchObject({
      status: 'paused',
      nextPeriod: null,
      phase: null,
    })
    expect(predictCycle({ periods: [], config: {}, today: k('2026-12-19') })).toMatchObject({ status: 'empty', nextPeriod: null })
  })

  it('starts from the onboarding date, carried forward by whole cycles', () => {
    const p = predictCycle({
      periods: [],
      config: { lastPeriodStart: k('2026-10-01'), avgCycleLength: 28, regularity: 'regular' },
      today: k('2026-12-19'),
    })
    expect(p).toMatchObject({ status: 'ok', source: 'config', projected: true, currentStart: '2026-11-26', cycleDay: 24 })
    expect(p.nextPeriod?.likely).toBe('2026-12-24')
  })

  it('uses the mean cycle length [R22] only when nothing else is known', () => {
    const p = predictCycle({ periods: [{ startDayKey: k('2026-12-10'), endDayKey: null }], config: {}, today: k('2026-12-12') })
    expect(p).toMatchObject({ source: 'default', cycleLength: 29, spread: 7, periodLength: null, phase: 'period' })
  })

  it('gentle note: two of the last three cycles outside 24–38 days, or bleeding over 8 days [R7]', () => {
    expect(predictCycle({ periods: history([28, 40, 22, 30]), config: {}, today: k('2026-11-20') }).gentleNote).toBe(true)
    expect(predictCycle({ periods: history([28, 28, 28], 9), config: {}, today: k('2026-09-30') }).gentleNote).toBe(true)
    const ongoing = [{ startDayKey: k('2026-12-08'), endDayKey: null }]
    expect(predictCycle({ periods: ongoing, config: {}, today: k('2026-12-16') }).gentleNote).toBe(true) // day 9
    expect(predictCycle({ periods: ongoing, config: {}, today: k('2026-12-15') }).gentleNote).toBe(false) // day 8
  })

  it('FIGO regularity limits by age [R7]', () => {
    expect([undefined, 20, 25, 26, 41, 42, 50].map((a) => regularityLimit(a))).toEqual([8, 9, 9, 7, 7, 9, 9])
    // 26–41: a 9-day spread is "varying", the same spread at 22 is not
    const p9 = history([26, 35, 30])
    expect(predictCycle({ periods: p9, config: {}, today: k('2026-09-10'), age: 30 }).irregular).toBe(true)
    expect(predictCycle({ periods: p9, config: {}, today: k('2026-09-10'), age: 22 }).irregular).toBe(false)
  })

  it('weights recent cycles more and uses the sample spread', () => {
    expect(recencyWeightedMean([30, 26])).toBeCloseTo(82 / 3)
    expect(sampleSd([28, 28])).toBe(0)
    expect(sampleSd([24, 35, 28, 31, 26, 33])).toBeCloseTo(4.23, 2)
    expect(sampleSd([28])).toBe(0)
  })
})

describe('cycle colour language of a day (DESIGN_SYSTEM §2.6)', () => {
  const today = k('2026-11-26')
  const p = predictCycle({ periods: regular28, config: {}, today })
  const mark = (d: string, spots: string[] = []) => dayMark(p, regular28, new Set(spots.map(k)) as Set<DayKey>, k(d), today)

  it('separates logged periods from estimates', () => {
    expect(mark('2026-11-17')).toEqual({ tone: 'period' })
    expect(mark('2026-12-14')).toEqual({ tone: 'predicted' })
    expect(mark('2026-12-18')).toEqual({ tone: 'predicted' }) // likely start + 5 bleeding days
    expect(mark('2026-12-13')).toEqual({ tone: 'range' })
    expect(mark('2026-12-02')).toEqual({ tone: 'fertile' })
    expect(mark('2026-11-30')).toEqual({ tone: 'fertile', marker: 'ovulation' })
    expect(mark('2026-11-24')).toEqual({ tone: 'fertile' })
    expect(mark('2026-11-10', ['2026-11-10'])).toEqual({ marker: 'spot' })
    expect(mark('2026-11-12')).toEqual({})
  })

  it('marks the days past the range as late', () => {
    const late = predictCycle({ periods: regular28, config: {}, today: k('2026-12-17') })
    expect(dayMark(late, regular28, new Set(), k('2026-12-16'), k('2026-12-17'))).toEqual({ tone: 'late' })
  })
})

describe('symptoms by cycle day', () => {
  it('needs three completed cycles and finds the most common days', () => {
    const p = predictCycle({ periods: regular28, config: {}, today: k('2026-11-26') })
    const days = [
      { dayKey: k('2026-06-01'), symptoms: ['cramps'] },
      { dayKey: k('2026-06-29'), symptoms: ['cramps', 'headache'] },
      { dayKey: k('2026-07-27'), symptoms: ['cramps'] },
      { dayKey: k('2026-08-24'), symptoms: ['headache'] },
    ]
    const out = symptomDays(p, days)
    expect(out?.get('cramps')).toEqual({ count: 3, commonDays: [1] })
    expect(out?.get('headache')?.count).toBe(2)
    expect(symptomDays(predictCycle({ periods: history([28]), config: {}, today: k('2026-07-10') }), days)).toBeNull()
  })
})
