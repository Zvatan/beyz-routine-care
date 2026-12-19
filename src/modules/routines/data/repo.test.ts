import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { AppDB } from '../../../core/db/db'
import type { ModuleAction } from '../../../core/modules/types'
import { parseDayKey } from '../../../core/time'
import { openTestDb } from '../../../test/db'
import { getRoutine, listRoutines, removeRoutine, runOf, runsBetween, saveRoutine, setStepDone } from './repo'

const k = (s: string) => parseDayKey(s)
const day = k('2026-12-19')
let db: AppDB

beforeEach(async () => {
  db = await openTestDb()
})
afterEach(() => db.close())

/** A stand-in module action that records what it wrote and reverted. */
function fakeWater() {
  const live = new Set<string>()
  let n = 0
  const action: ModuleAction = {
    run: async () => {
      const id = `log${++n}`
      live.add(id)
      return id
    },
    revert: async (id) => {
      live.delete(id)
    },
  }
  return { live, action }
}

async function morning() {
  const id = await saveRoutine(db, {
    name: ' Sabah ',
    timeOfDay: 'morning',
    days: [],
    reminder: false,
    steps: [
      { id: 's1', text: 'Bir bardak su', action: { moduleId: 'water', action: 'addLog', payload: { amountMl: 200 } } },
      { id: 's2', text: 'Esneme', durationMin: 5 },
      { id: 's3', text: '   ' },
    ],
  })
  const routine = await getRoutine(db, id)
  if (!routine) throw new Error('not saved')
  return routine
}

describe('routines repository', () => {
  it('saves a new routine with its own id, trimming and dropping empty steps', async () => {
    const r = await morning()
    expect(r).toMatchObject({ name: 'Sabah', archived: false })
    expect(r.steps.map((s) => s.id)).toEqual(['s1', 's2'])
    await saveRoutine(db, { id: r.id, name: 'Sabah rutini', timeOfDay: 'morning', days: [1], reminder: true, steps: r.steps })
    expect((await listRoutines(db)).map((x) => x.name)).toEqual(['Sabah rutini'])
  })

  it('a linked step writes exactly one record and unticking reverts that record (PRD M05 acceptance)', async () => {
    const r = await morning()
    const water = fakeWater()
    const resolve = () => water.action
    await setStepDone(db, r, 's1', day, true, resolve)
    await setStepDone(db, r, 's1', day, true, resolve) // ticking twice writes nothing more
    expect(water.live.size).toBe(1)
    const run = await runOf(db, r.id, day)
    expect(run?.actionRefs).toEqual({ s1: 'log1' })
    await setStepDone(db, r, 's1', day, false, resolve)
    expect(water.live.size).toBe(0)
    expect((await runOf(db, r.id, day))?.actionRefs).toEqual({})
  })

  it('stores the day completion and clears it when a step is unticked', async () => {
    const r = await morning()
    const resolve = () => undefined
    await setStepDone(db, r, 's1', day, true, resolve)
    const done = await setStepDone(db, r, 's2', day, true, resolve, 1000)
    expect(done.completedAt).toBe(1000)
    expect((await runsBetween(db, day, day))[0]?.doneStepIds).toEqual(['s1', 's2'])
    const reopened = await setStepDone(db, r, 's2', day, false, resolve)
    expect(reopened.completedAt).toBeUndefined()
  })

  it('soft-deletes with undo', async () => {
    const r = await morning()
    const undo = await removeRoutine(db, r.id)
    expect(await listRoutines(db)).toHaveLength(0)
    await undo()
    expect(await listRoutines(db)).toHaveLength(1)
  })
})
