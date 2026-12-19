// F1-13 acceptance (PRD X02, ARCHITECTURE §10): ≥ 40 Turkish sentences through the real module matchers.
// Lives in the app layer, the one place allowed to import every module.
import { beforeAll, describe, expect, it } from 'vitest'
import type { CaffeineDrinkRecord } from '../core/db/types'
import { parseQuickAdd } from '../core/nlp/parse'
import { DRINK_LIBRARY } from '../modules/caffeine/domain/caffeine'
import { tw as caffeineT } from '../modules/caffeine/i18n'
import { drinkCache, matchCaffeine } from '../modules/caffeine/nlp'
import { matchMood } from '../modules/mood/nlp'
import { matchCycle } from '../modules/cycle/nlp'
import { matchSleep } from '../modules/sleep/nlp'
import { matchTask, taskTitle } from '../modules/tasks/nlp'
import { matchWater } from '../modules/water/nlp'

// Friday 18 December 2026, 10:00 (Europe/Istanbul)
const NOW = new Date(2026, 11, 18, 10, 0).getTime()
const MATCHERS = [matchSleep, matchWater, matchCaffeine, matchMood]

beforeAll(() => {
  drinkCache.drinks = DRINK_LIBRARY.map(
    (d, order) =>
      ({
        id: d.id,
        name: caffeineT(`drinks.${d.id}`),
        defaultVolumeMl: d.defaultVolumeMl,
        mgPerServing: d.mgPerServing,
        icon: d.icon,
        order,
        isBuiltIn: true,
        createdAt: 0,
        updatedAt: 0,
        deletedAt: null,
        rev: 1,
      }) satisfies CaffeineDrinkRecord,
  )
})

const top = (text: string) => parseQuickAdd(text, NOW, 240, MATCHERS)[0]
const chips = (text: string) => top(text)?.chips ?? []

describe('water', () => {
  it.each([
    ['2 bardak su', '400 ml'],
    ['500 ml su', '500 ml'],
    ['1,5 litre su', '1,5 L'],
    ['yarım litre su', '500 ml'],
    ['bir şişe su', '500 ml'],
    ['su içtim', '200 ml'],
    ['3 bardak suyu içtim', '600 ml'],
    ['1 lt su', '1 L'],
    ['İKİ BARDAK SU', '400 ml'],
    ['bir buçuk litre su', '1,5 L'],
  ])('%s → %s', (text, amount) => {
    expect(top(text)?.kind).toBe('water.add')
    expect(chips(text)[1]).toBe(amount)
  })

  it('keeps the named time and never logs in the future', () => {
    // 14:30 is still ahead at 10:00, so the log is clamped to now
    expect(chips("14:30'da 300 ml su")).toEqual(['Su', '300 ml', '10:00'])
    expect(chips("08:30'da 300 ml su")[2]).toBe('08:30')
    expect(chips('su')[2]).toBe('Şimdi')
  })
})

describe('caffeine', () => {
  it.each([
    ['türk kahvesi', 'Türk kahvesi', '56 mg'],
    ['Türk Kahvesi', 'Türk kahvesi', '56 mg'],
    ['14:30 filtre kahve', 'Filtre kahve', '96 mg'],
    ['2 çay', '2 × Çay', '40 mg'],
    ['2 bardak çay', '2 × Çay', '40 mg'],
    ['ÇAY', 'Çay', '20 mg'],
    ['iki fincan kahve', '2 × Türk kahvesi', '112 mg'],
    ['duble espresso', '2 × Espresso', '128 mg'],
    ['bir latte', 'Latte / cappuccino', '64 mg'],
    ['yeşil çay', 'Yeşil çay', '24 mg'],
    ['kola', 'Kola', '30 mg'],
    ['enerji içeceği', 'Enerji içeceği', '75 mg'],
    ['red bull', 'Enerji içeceği', '75 mg'],
  ])('%s → %s, %s', (text, drink, mg) => {
    expect(top(text)?.kind).toBe('caffeine.add')
    expect(chips(text).slice(1, 3)).toEqual([drink, mg])
  })

  it('is less sure about a bare "kahve" and takes the time from the text', () => {
    expect(top('kahve')?.confidence).toBeLessThan(0.7)
    expect(top('filtre kahve')?.confidence).toBeGreaterThan(0.9)
    expect(chips('08:15 filtre kahve')[3]).toBe('08:15')
    expect(chips('14:30 filtre kahve')[3]).toBe('10:00') // still ahead → clamped to now
  })
})

describe('mood and energy', () => {
  it.each([
    ['ruh halim 4', ['Ruh hali', 'Ruh hali: İyi']],
    ['enerji 2', ['Ruh hali', 'Enerji: Düşük']],
    ['ruh halim 3 enerjim 4', ['Ruh hali', 'Ruh hali: Normal', 'Enerji: Yüksek']],
    ['moralim 5', ['Ruh hali', 'Ruh hali: Çok iyi']],
    ['enerjim 1', ['Ruh hali', 'Enerji: Çok düşük']],
  ])('%s', (text, expected) => {
    expect(top(text)?.kind).toBe('mood.add')
    expect(chips(text)).toEqual(expected)
  })

  it('rejects values outside 1–5', () => {
    expect(top('ruh halim 6')).toBeUndefined()
  })
})

describe('sleep', () => {
  it.each([
    ['23:30-07:10 uyudum', '23:30 – 07:10', '7 sa 40 dk'],
    ['23:40 - 07:10 uyku', '23:40 – 07:10', '7 sa 30 dk'],
    ["23:30'da yattım 7'de kalktım", '23:30 – 07:00', '7 sa 30 dk'],
    ["00:30'da yattım 08:00'de uyandım", '00:30 – 08:00', '7 sa 30 dk'],
  ])('%s → %s (%s)', (text, range, duration) => {
    expect(top(text)?.kind).toBe('sleep.add')
    expect(chips(text).slice(1)).toEqual([range, duration])
  })

  it('accepts a bare range with less confidence and ignores sleep talk without times', () => {
    expect(top('22:00-06:00')?.confidence).toBeLessThan(0.7)
    expect(top('dün gece iyi uyudum')).toBeUndefined()
  })
})

describe('nothing to save', () => {
  it.each(['merhaba', "yarın 10'da diş hekimi", 'kitap oku', '', '   '])('%j → no intent', (text) => {
    expect(top(text)).toBeUndefined()
  })
})

describe('tasks (F2: dated tasks and the fallback)', () => {
  const ALL = [...MATCHERS, matchTask]
  const best = (text: string) => parseQuickAdd(text, NOW, 240, ALL)[0]

  it.each([
    ["yarın 10'da diş hekimi", 'Diş hekimi', '19 Aralık Cumartesi 10:00'],
    ['cuma fatura öde', 'Fatura öde', '18 Aralık Cuma'],
    ['2 saat sonra annemi ara', 'Annemi ara', '18 Aralık Cuma 12:00'],
    ['pazartesiye toplantı notları', 'Toplantı notları', '21 Aralık Pazartesi'],
    ["saat 9'da yoga", 'Yoga', '18 Aralık Cuma 09:00'],
    ['12 ocak doğum günü hediyesi', 'Doğum günü hediyesi', '12 Ocak Salı'],
    ['Öbür gün kargo', 'Kargo', '20 Aralık Pazar'],
    ['akşam İlaç kutusunu yenile', 'İlaç kutusunu yenile', '18 Aralık Cuma 19:00'],
  ])('%s → %s (%s)', (text, title, when) => {
    expect(best(text)?.kind).toBe('tasks.dated')
    expect(best(text)?.chips).toEqual(['Görev', title, when])
  })

  it('turns text nobody understood into a plain task, offered with low confidence', () => {
    expect(best('kitap oku')).toMatchObject({ kind: 'tasks.plain', chips: ['Görev', 'Kitap oku', 'tarihsiz'] })
    expect(best('kitap oku')?.confidence).toBeLessThan(0.5)
  })

  it('never wins over a module that understood the text, but stays as an alternative', () => {
    const all = parseQuickAdd('2 bardak su', NOW, 240, ALL)
    expect(all[0]?.kind).toBe('water.add')
    expect(all.map((i) => i.kind)).toContain('tasks.plain')
    expect(parseQuickAdd('14:30 filtre kahve', NOW, 240, ALL)[0]?.kind).toBe('caffeine.add')
  })

  it('keeps the user spelling in titles and ignores a bare date', () => {
    expect(taskTitle("Yarın 10'da Diş Hekimi", "yarın 10 da")).toBe('Diş Hekimi')
    expect(best('yarın')).toBeUndefined()
  })
})

describe('cycle (F3)', () => {
  const ALL = [...MATCHERS, matchCycle]
  const best = (text: string) => parseQuickAdd(text, NOW, 240, ALL)[0]

  it.each([
    ['regl oldum', 'cycle.start', ['Döngü', 'Regl başladı', '18 Aralık']],
    ['dün reglim başladı', 'cycle.start', ['Döngü', 'Regl başladı', '17 Aralık']],
    ['adet oldum', 'cycle.start', ['Döngü', 'Regl başladı', '18 Aralık']],
    ['adetim bitti', 'cycle.end', ['Döngü', 'Regl bitti', '18 Aralık']],
    ['Regl bitti', 'cycle.end', ['Döngü', 'Regl bitti', '18 Aralık']],
    ['kramp ve baş ağrısı', 'cycle.day', ['Döngü', 'Kramp', 'Baş ağrısı', '18 Aralık']],
    ['lekelenme', 'cycle.day', ['Döngü', 'Lekelenme', '18 Aralık']],
  ])('%s → %s', (text, kind, chips) => {
    expect(best(text)?.kind).toBe(kind)
    expect(best(text)?.chips).toEqual(chips)
  })

  it('does not read "adet" as a period when it means "piece"', () => {
    expect(best('5 adet paket geldi')).toBeUndefined()
  })
})

