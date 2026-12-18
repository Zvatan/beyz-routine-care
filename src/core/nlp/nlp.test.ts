import { describe, expect, it } from 'vitest'
import { normalize, numberAt, toNumber, tokenize, without } from './normalize'
import { buildInput, logMoment, parseQuickAdd } from './parse'
import { parseWhen } from './when'

// Friday 18 December 2026, 10:00 (Europe/Istanbul, see vitest config)
const NOW = new Date(2026, 11, 18, 10, 0).getTime()
const at = (d: number, h: number, m = 0, month = 11, year = 2026) => new Date(year, month, d, h, m).getTime()
const when = (text: string) => parseWhen(tokenize(normalize(text)), NOW)

describe('normalize', () => {
  it('lower-cases Turkish correctly and splits apostrophe suffixes', () => {
    expect(normalize('İLAÇ ve IŞIK')).toBe('ilaç ve ışık')
    expect(normalize("Yarın 10'da Diş Hekimi")).toBe('yarın 10 da diş hekimi')
    expect(normalize('Cumartesi’ye   kahve!')).toBe('cumartesi ye kahve')
  })

  it('keeps decimals, clock times and ranges', () => {
    expect(normalize('1,5 litre su.')).toBe('1,5 litre su')
    expect(normalize('14.30 filtre kahve')).toBe('14.30 filtre kahve')
    expect(normalize('23:40 – 07:10 uyudum')).toBe('23:40-07:10 uyudum')
    expect(normalize('su, çay')).toBe('su çay')
  })

  it('reads numbers in digits and words, with "buçuk"', () => {
    expect(toNumber('2')).toBe(2)
    expect(toNumber('1,5')).toBe(1.5)
    expect(toNumber('iki')).toBe(2)
    expect(toNumber('yarım')).toBe(0.5)
    expect(toNumber('su')).toBeNull()
    expect(numberAt(['bir', 'buçuk', 'litre'], 0)).toEqual({ value: 1.5, used: 2 })
    expect(without('yarın 10 da diş hekimi', 'yarın 10 da')).toBe('diş hekimi')
    expect(without('su', '')).toBe('su')
  })
})

describe('parseWhen', () => {
  it('reads clock times in several forms', () => {
    expect(when('14:30 filtre kahve')).toEqual({ at: at(18, 14, 30), hasTime: true, text: '14:30' })
    expect(when('14.30 kahve')?.at).toBe(at(18, 14, 30))
    expect(when("saat 9'da ilaç")).toEqual({ at: at(18, 9), hasTime: true, text: 'saat 9 da' })
    expect(when("10'da toplantı")?.at).toBe(at(18, 10))
    expect(when('akşam yürüyüş')?.at).toBe(at(18, 19))
    expect(when('öğleden sonra ara')?.at).toBe(at(18, 15))
  })

  it('reads days, weekdays with suffixes and dates', () => {
    expect(when("yarın 10'da diş hekimi")).toEqual({ at: at(19, 10), hasTime: true, text: 'yarın 10 da' })
    expect(when('dün 2 bardak su')).toEqual({ at: at(17, 10), hasTime: false, text: 'dün' })
    expect(when('öbür gün sinema')?.at).toBe(at(20, 10))
    expect(when('pazartesiye rapor')?.at).toBe(at(21, 10))
    expect(when('cuma fatura öde')?.at).toBe(at(18, 10)) // today is Friday
    expect(when('cumartesi günü kahvaltı')?.text).toBe('cumartesi günü')
    expect(when('12 ocak vize')?.at).toBe(at(12, 10, 0, 0, 2027))
    expect(when('25 aralıkta yılbaşı alışverişi')?.at).toBe(at(25, 10))
  })

  it('reads relative moments', () => {
    expect(when('2 saat sonra annemi ara')).toEqual({ at: NOW + 2 * 3_600_000, hasTime: true, text: '2 saat sonra' })
    expect(when('yarım saat önce kahve')?.at).toBe(NOW - 30 * 60_000)
    expect(when('30 dk sonra')?.at).toBe(NOW + 30 * 60_000)
  })

  it('finds nothing in plain text and ignores ranges and amounts', () => {
    expect(when('2 bardak su')).toBeNull()
    expect(when('ruh halim 4')).toBeNull()
    expect(when('23:30-07:10 uyudum')).toBeNull()
  })
})

describe('parseQuickAdd', () => {
  it('builds the input with the date words removed and ranks intents', async () => {
    const input = buildInput("Yarın 10'da diş hekimi", NOW, 240)
    expect(input.rest).toBe('diş hekimi')
    const intents = parseQuickAdd('su', NOW, 240, [
      () => ({ moduleId: 'water', kind: 'a', confidence: 0.4, chips: [], save: async () => ({ message: '' }) }),
      () => null,
      () => ({ moduleId: 'mood', kind: 'b', confidence: 0.9, chips: [], save: async () => ({ message: '' }) }),
    ])
    expect(intents.map((i) => i.kind)).toEqual(['b', 'a'])
    expect(parseQuickAdd('  ', NOW, 240, [])).toEqual([])
    expect(await intents[0]?.save()).toEqual({ message: '' })
  })

  it('never puts a log in the future', () => {
    expect(logMoment(buildInput('22:00 kahve', NOW, 240))).toBe(NOW)
    expect(logMoment(buildInput('08:30 kahve', NOW, 240))).toBe(at(18, 8, 30))
    expect(logMoment(buildInput('kahve', NOW, 240))).toBe(NOW)
  })
})
