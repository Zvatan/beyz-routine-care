import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { openTestDb } from '../../test/db'
import { SCHEMA_V1 } from '../db/schema'
import type { AppDB } from '../db/db'
import { parseDayKey } from '../time'
import { dependentsOf, disableWithDependents, enableWithDependencies, requiredBy } from './dependencies'
import { MODULES, MODULE_IDS, getModule } from './registry'
import { deleteModuleData, getEnabledModuleIds, matchPreset, presetModules, setEnabledModules, setModuleConfig, setModuleEnabled } from './repo'

describe('registry', () => {
  it('lists the 16 selectable modules once each', () => {
    expect(MODULES).toHaveLength(16)
    expect(new Set(MODULE_IDS).size).toBe(16)
  })

  it('only references real tables, each owned by at most one module', () => {
    const owned = MODULES.flatMap((m) => m.tables)
    for (const t of owned) expect(Object.keys(SCHEMA_V1)).toContain(t)
    expect(new Set(owned).size).toBe(owned.length)
  })

  it('throws for unknown ids', () => {
    expect(() => getModule('nope' as never)).toThrow()
  })
})

describe('dependencies', () => {
  it('planner requires tasks', () => {
    expect(requiredBy('planner')).toEqual(['tasks'])
    expect(requiredBy('water')).toEqual([])
    expect(dependentsOf('tasks')).toEqual(['planner'])
  })

  it('enabling planner also enables tasks', () => {
    expect([...enableWithDependencies(new Set(), 'planner')].sort()).toEqual(['planner', 'tasks'])
  })

  it('disabling tasks also disables planner, and reports it', () => {
    const { next, alsoDisabled } = disableWithDependents(new Set(['tasks', 'planner', 'water'] as const), 'tasks')
    expect([...next]).toEqual(['water'])
    expect(alsoDisabled).toEqual(['planner'])
  })

  it('does not report dependents that were already off', () => {
    expect(disableWithDependents(new Set(['tasks'] as const), 'tasks').alsoDisabled).toEqual([])
  })
})

describe('repository', () => {
  let db: AppDB
  beforeEach(async () => {
    db = await openTestDb()
  })
  afterEach(() => db.close())

  it('starts with nothing enabled', async () => {
    expect((await getEnabledModuleIds(db)).size).toBe(0)
  })

  it('enables with dependencies and disables with dependents', async () => {
    expect((await setModuleEnabled(db, 'planner', true, 5)).sort()).toEqual(['planner', 'tasks'])
    expect([...(await getEnabledModuleIds(db))].sort()).toEqual(['planner', 'tasks'])
    expect((await db.modules.get('tasks'))?.enabledAt).toBe(5)

    expect((await setModuleEnabled(db, 'tasks', false)).sort()).toEqual(['planner', 'tasks'])
    expect((await getEnabledModuleIds(db)).size).toBe(0)
    // Rows stay: turning off only hides
    expect(await db.modules.count()).toBe(2)

    expect(await setModuleEnabled(db, 'tasks', true, 9)).toEqual(['tasks'])
    expect(await db.modules.get('tasks')).toMatchObject({ enabled: true, enabledAt: 9 })
  })

  it('keeps module data when disabling, clears it only on explicit delete', async () => {
    await setModuleEnabled(db, 'water', true)
    await db.waterLogs.add({ id: 'w', at: 1, tzOffset: 180, dayKey: parseDayKey('2026-12-17'), source: 'manual', amountMl: 200 })
    await setModuleEnabled(db, 'water', false)
    expect(await db.waterLogs.count()).toBe(1)
    await deleteModuleData(db, 'water')
    expect(await db.waterLogs.count()).toBe(0)
    await deleteModuleData(db, 'planner') // owns no tables
  })
})

describe('presets', () => {
  let db: AppDB
  beforeEach(async () => {
    db = await openTestDb()
  })
  afterEach(() => db.close())

  it('applies a preset exactly and recognises it', async () => {
    await setModuleEnabled(db, 'journal', true)
    await setEnabledModules(db, presetModules('health'))
    const enabled = await getEnabledModuleIds(db)
    expect(enabled.has('journal')).toBe(false)
    expect(enabled.has('water')).toBe(true)
    expect(matchPreset(enabled)).toBe('health')
    await setEnabledModules(db, ['planner'])
    // planner brings tasks with it
    expect([...(await getEnabledModuleIds(db))].sort()).toEqual(['planner', 'tasks'])
    expect(matchPreset(await getEnabledModuleIds(db))).toBeNull()
    await setEnabledModules(db, presetModules('all'))
    expect(matchPreset(await getEnabledModuleIds(db))).toBe('all')
  })

  it('merges module config without enabling the module', async () => {
    await setModuleConfig(db, 'cycle', { avgCycleLength: 30 })
    await setModuleConfig(db, 'cycle', { avgPeriodLength: 5 })
    const row = await db.modules.get('cycle')
    expect(row?.config).toEqual({ avgCycleLength: 30, avgPeriodLength: 5 })
    expect(row?.enabled).toBe(false)
  })
})
