import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { AppDB } from '../db/db'
import { openTestDb } from '../../test/db'
import { catalog, getLayout, nextSize, resolveLayout, saveLayout, type AvailableWidget, type WidgetSlot } from './layout'

const water: AvailableWidget = { type: 'water.today', moduleId: 'water', sizes: ['S', 'M'], defaultSize: 'M' }
const sleep: AvailableWidget = { type: 'sleep.lastNight', moduleId: 'sleep', sizes: ['S', 'M'], defaultSize: 'S' }
const mood: AvailableWidget = { type: 'mood.today', moduleId: 'mood', sizes: ['S', 'M'], defaultSize: 'M' }
const slot = (id: string, w: AvailableWidget, size = w.defaultSize): WidgetSlot => ({ instanceId: id, widgetType: w.type, moduleId: w.moduleId, size })

describe('resolveLayout', () => {
  it('places each enabled module once when nothing is stored', () => {
    const { visible, toPlace } = resolveLayout(undefined, [water, sleep])
    expect(visible).toEqual([])
    expect(toPlace.map((s) => [s.widgetType, s.size])).toEqual([
      ['water.today', 'M'],
      ['sleep.lastNight', 'S'],
    ])
  })

  it('keeps the stored order, hides closed modules and never re-adds a removed widget', () => {
    const stored = { widgets: [slot('a', sleep), slot('b', water), slot('c', mood)], placedModules: ['water', 'sleep', 'mood', 'caffeine'] as const }
    // mood is off now; caffeine was placed once and removed by the user
    const caffeine: AvailableWidget = { type: 'caffeine.today', moduleId: 'caffeine', sizes: ['S'], defaultSize: 'S' }
    const { visible, toPlace } = resolveLayout({ widgets: stored.widgets, placedModules: [...stored.placedModules] }, [water, sleep, caffeine])
    expect(visible.map((s) => s.instanceId)).toEqual(['a', 'b'])
    expect(toPlace).toEqual([])
  })

  it('falls back to the default size when a size is no longer offered', () => {
    const { visible } = resolveLayout({ widgets: [slot('a', water, 'L')] }, [water])
    expect(visible[0]?.size).toBe('M')
  })
})

describe('catalog and sizes', () => {
  it('offers only widgets not on Today', () => {
    expect(catalog([slot('a', water)], [water, sleep]).map((w) => w.type)).toEqual(['sleep.lastNight'])
  })

  it('cycles through the widget sizes', () => {
    expect(nextSize('S', ['S', 'M'])).toBe('M')
    expect(nextSize('M', ['S', 'M'])).toBe('S')
    expect(nextSize('L', ['S', 'M'])).toBe('S')
  })
})

describe('saveLayout', () => {
  let db: AppDB
  beforeEach(async () => {
    db = await openTestDb()
  })
  afterEach(() => db.close())

  it('persists the order, keeps hidden slots and remembers placed modules after a removal', async () => {
    await saveLayout(db, [slot('a', water), slot('b', sleep), slot('c', mood)])
    // mood turned off: only two visible; reorder them
    await saveLayout(db, [slot('b', sleep), slot('a', water)])
    let stored = await getLayout(db)
    expect(stored?.widgets.map((s) => s.instanceId)).toEqual(['b', 'a', 'c'])

    await saveLayout(db, [slot('b', sleep), slot('a', water)], { remove: 'a' })
    stored = await getLayout(db)
    expect(stored?.widgets.map((s) => s.instanceId)).toEqual(['b', 'c'])
    expect(stored?.placedModules).toEqual(expect.arrayContaining(['water', 'sleep', 'mood']))
    // the removed water widget does not come back by itself
    expect(resolveLayout(stored, [water, sleep]).toPlace).toEqual([])
  })
})
