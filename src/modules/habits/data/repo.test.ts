import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { dayFlagsBetween, getDayFlags, setDayFlag } from '../../../core/dayflags/dayFlags'
import type { AppDB } from '../../../core/db/db'
import { parseDayKey, type DayKey } from '../../../core/time'
import { openTestDb } from '../../../test/db'
import { dayStatus, streak } from '../domain/habits'
import { getHabit, habitInput, listHabits, logsBetween, removeHabit, saveHabit, setDayValue, toggleSkip, valuesOf } from './repo'

const k = (s: string) => parseDayKey(s)
const today = k('2026-12-19')
let db: AppDB

beforeEach(async () => {
  db = await openTestDb()
})
afterEach(() => db.close())

async function reading() {
  const id = await saveHabit(db, {
    name: ' Kitap ',
    icon: 'book-open',
    family: 'lavender',
    kind: 'count',
    target: 10,
    unit: 'sayfa',
    frequency: { type: 'daily' },
    startDayKey: k('2026-12-15'),
  })
  const habit = await getHabit(db, id)
  if (!habit) throw new Error('not saved')
  return habit
}

describe('habits repository', () => {
  it('saves a new habit with its own id and edits it in place', async () => {
    const h = await reading()
    expect(h).toMatchObject({ name: 'Kitap', target: 10, archived: false })
    await saveHabit(db, { ...h, id: h.id, name: 'Kitap okuma', kind: 'boolean', target: 7 })
    expect((await listHabits(db)).map((x) => [x.name, x.target])).toEqual([['Kitap okuma', 1]])
  })

  it('keeps one log per day, removes it at zero and undoes each change', async () => {
    const h = await reading()
    await setDayValue(db, h, today, 4)
    const undo = await setDayValue(db, h, today, 10)
    let logs = await logsBetween(db, today, today)
    expect(logs).toHaveLength(1)
    expect(logs[0]).toMatchObject({ value: 10, status: 'done' })
    await undo()
    logs = await logsBetween(db, today, today)
    expect(logs[0]).toMatchObject({ value: 4, status: 'partial' })
    await setDayValue(db, h, today, 0)
    expect(await logsBetween(db, today, today)).toHaveLength(0)
  })

  it('a skipped day keeps the streak; hard-day flags halve the target', async () => {
    const h = await reading()
    await setDayValue(db, h, k('2026-12-16'), 10)
    await toggleSkip(db, h, k('2026-12-17'))
    await setDayValue(db, h, k('2026-12-18'), 10)
    await setDayFlag(db, today, 'hardDay', true)
    await setDayValue(db, h, today, 5) // half of 10 on a hard day
    const logs = await logsBetween(db, k('2026-12-15'), today)
    const flags = await dayFlagsBetween(db, k('2026-12-15'), today)
    const input = habitInput(h, logs, flags, 1)
    expect(dayStatus(input, today)).toBe('done')
    expect(streak(input, today)).toBe(3)
    expect(valuesOf(h.id, logs).get(k('2026-12-17'))).toEqual({ value: 0, skipped: true })
  })

  it('a linked habit marks itself from the metric, nothing written', async () => {
    const h = await reading()
    const linked = { ...h, linkedMetric: { moduleId: 'water' as const, metricId: 'goalPercent', threshold: 100 } }
    const metric = new Map<DayKey, number>([
      [k('2026-12-18'), 104],
      [today, 60],
    ])
    const input = habitInput(linked, [], new Map(), 1, metric)
    expect(dayStatus(input, k('2026-12-18'))).toBe('done')
    expect(dayStatus(input, today)).toBe('none')
    expect(await logsBetween(db, k('2026-12-01'), today)).toHaveLength(0)
  })

  it('day flags: set, clear and undo', async () => {
    const undo = await setDayFlag(db, today, 'sick', true)
    expect(await getDayFlags(db, today)).toMatchObject({ sick: true, hardDay: false })
    await undo()
    expect((await getDayFlags(db, today))?.sick).toBe(false)
    const again = await setDayFlag(db, today, 'restDay', true)
    await again()
    expect((await getDayFlags(db, today))?.restDay).toBe(false)
  })

  it('soft-deletes with undo', async () => {
    const h = await reading()
    const undo = await removeHabit(db, h.id)
    expect(await listHabits(db)).toHaveLength(0)
    await undo()
    expect(await listHabits(db)).toHaveLength(1)
  })
})
