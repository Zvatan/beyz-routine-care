import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { AppDB } from '../../../core/db/db'
import { updateProfile } from '../../../core/db/repo'
import { setModuleConfig } from '../../../core/modules/repo'
import { parseDayKey } from '../../../core/time'
import { openTestDb } from '../../../test/db'
import {
  ageOn,
  cycleDaysBetween,
  endPeriod,
  getCycleConfig,
  getCycleDay,
  listPeriods,
  loadCycle,
  removePeriod,
  saveCycleConfig,
  saveCycleDay,
  savePeriod,
  startPeriod,
} from './repo'

const k = (s: string) => parseDayKey(s)
let db: AppDB

beforeEach(async () => {
  db = await openTestDb()
})
afterEach(() => db.close())

describe('cycle repository', () => {
  it('starts and ends a period, never twice, with undo', async () => {
    const started = await startPeriod(db, k('2026-12-01'))
    expect(started).not.toBeNull()
    expect(await startPeriod(db, k('2026-12-02'))).toBeNull() // one is running
    const ended = await endPeriod(db, k('2026-12-05'))
    expect((await listPeriods(db))[0]).toMatchObject({ startDayKey: '2026-12-01', endDayKey: '2026-12-05' })
    expect(await startPeriod(db, k('2026-12-03'))).toBeNull() // that day is already covered
    await ended?.undo()
    expect((await listPeriods(db))[0]?.endDayKey).toBeNull()
    await started?.undo()
    expect(await listPeriods(db)).toHaveLength(0)
    expect(await endPeriod(db, k('2026-12-06'))).toBeNull()
  })

  it('edits periods, keeping the end on or after the start, and deletes with undo', async () => {
    const id = await savePeriod(db, { startDayKey: k('2026-11-10'), endDayKey: k('2026-11-08') })
    expect((await listPeriods(db))[0]).toMatchObject({ startDayKey: '2026-11-10', endDayKey: '2026-11-10' })
    await savePeriod(db, { id, startDayKey: k('2026-11-09'), endDayKey: k('2026-11-13') })
    const undo = await removePeriod(db, id)
    expect(await listPeriods(db)).toHaveLength(0)
    await undo()
    expect((await listPeriods(db))[0]).toMatchObject({ startDayKey: '2026-11-09', endDayKey: '2026-11-13' })
  })

  it('keeps one row per day, brings a deleted day back instead of adding a duplicate', async () => {
    const day = k('2026-12-03')
    await saveCycleDay(db, day, { flow: 'light', symptoms: ['cramps'] })
    const undo = await saveCycleDay(db, day, { flow: 'heavy', symptoms: ['cramps', 'custom:Migren'], note: '  yorgun  ' })
    expect(await getCycleDay(db, day)).toMatchObject({ flow: 'heavy', symptoms: ['cramps', 'custom:Migren'], note: 'yorgun' })
    await undo()
    expect((await getCycleDay(db, day))?.flow).toBe('light')
    await saveCycleDay(db, day, { symptoms: [] }) // empty → removed
    expect(await getCycleDay(db, day)).toBeUndefined()
    await saveCycleDay(db, day, { flow: 'spotting', symptoms: [] }) // the unique dayKey row comes back
    expect((await cycleDaysBetween(db, day, day)).map((d) => d.flow)).toEqual(['spotting'])
    expect(await db.cycleDays.count()).toBe(1)
  })

  it('reads the onboarding answers defensively', async () => {
    await setModuleConfig(db, 'cycle', {
      lastPeriodStart: '2026-12-01',
      avgCycleLength: 200,
      avgPeriodLength: 5,
      regularity: 'yes',
      hormonalContraception: 'true',
    })
    expect(await getCycleConfig(db)).toMatchObject({
      lastPeriodStart: '2026-12-01',
      avgCycleLength: undefined,
      avgPeriodLength: 5,
      regularity: undefined,
      hormonalContraception: false,
    })
    await saveCycleConfig(db, { regularity: 'regular', hormonalContraception: true })
    expect(await getCycleConfig(db)).toMatchObject({ regularity: 'regular', hormonalContraception: true })
  })

  it('works out the age for FIGO bands and pauses during pregnancy', async () => {
    expect(ageOn('1998-12-20', k('2026-12-19'))).toBe(27)
    expect(ageOn('1998-12-19', k('2026-12-19'))).toBe(28)
    expect(ageOn(undefined, k('2026-12-19'))).toBeUndefined()
    await savePeriod(db, { startDayKey: k('2026-12-01'), endDayKey: k('2026-12-05') })
    expect((await loadCycle(db, k('2026-12-19'))).prediction.status).toBe('ok')
    await updateProfile(db, { specialStatus: 'pregnant' })
    expect((await loadCycle(db, k('2026-12-19'))).prediction.status).toBe('paused')
  })
})
