import { describe, expect, it } from 'vitest'
import {
  formatBytes,
  formatDateFull,
  formatDateTime,
  formatDayLong,
  formatDuration,
  formatKg,
  formatLiters,
  formatMl,
  formatNumber,
  formatPercent,
  formatTime,
  formatVolume,
} from './format'
import { addModuleResources, i18n } from './i18n'
import { foldForSearch, normalizeForSearch, trLower, trUpper } from './text'

describe('i18n', () => {
  it('is initialised synchronously in Turkish', () => {
    expect(i18n.language).toBe('tr')
    expect(i18n.t('tabs.today')).toBe('Bugün')
    expect(i18n.t('common.comingInPhase', { phase: 2 })).toBe('Bu bölüm 2. aşamada geliyor.')
  })

  it('accepts module namespaces', () => {
    addModuleResources('test-module', { hello: 'Merhaba' })
    expect(i18n.getResource('tr', 'test-module', 'hello')).toBe('Merhaba')
  })
})

describe('Turkish case helpers', () => {
  it('maps dotted and dotless i correctly', () => {
    expect(trLower('İSTANBUL IŞIK')).toBe('istanbul ışık')
    expect(trUpper('istanbul ışık')).toBe('İSTANBUL IŞIK')
  })
})

describe('search normalisation', () => {
  it('folds Turkish letters', () => {
    expect(foldForSearch('Günlük Çay Şeker Ilık İğne Öğle')).toBe('gunluk cay seker ilik igne ogle')
  })

  it('matches with and without diacritics or case', () => {
    expect(normalizeForSearch('İstanbul')).toEqual(normalizeForSearch('istanbul'))
    expect(normalizeForSearch('Günlük')).toEqual(['gunluk'])
  })

  it('splits, deduplicates and drops 1-char tokens', () => {
    expect(normalizeForSearch("Bugün 2 bardak su, su'yu içtim! a")).toEqual(['bugun', 'bardak', 'su', 'yu', 'ictim'])
    expect(normalizeForSearch('')).toEqual([])
  })

  it('caps the token count at 500', () => {
    const text = Array.from({ length: 600 }, (_, i) => `k${i}`).join(' ')
    expect(normalizeForSearch(text)).toHaveLength(500)
  })
})

describe('formatting (DESIGN_SYSTEM §13)', () => {
  it('formats numbers the Turkish way', () => {
    expect(formatNumber(1250)).toBe('1.250')
    expect(formatNumber(62.45, 1)).toBe('62,5')
    expect(formatNumber(9999)).toBe('9.999')
  })

  it('formats volumes and weights', () => {
    expect(formatMl(1250)).toBe('1.250 ml')
    expect(formatLiters(1200)).toBe('1,2 L')
    expect(formatLiters(2000)).toBe('2 L')
    expect(formatVolume(800)).toBe('800 ml')
    expect(formatVolume(1250)).toBe('1,3 L')
    expect(formatKg(62.4)).toBe('62,4 kg')
  })

  it('formats percentages with a leading sign', () => {
    expect(formatPercent(0.85)).toBe('%85')
  })

  it('formats durations without trailing dots', () => {
    expect(formatDuration(450)).toBe('7 sa 30 dk')
    expect(formatDuration(45)).toBe('45 dk')
    expect(formatDuration(120)).toBe('2 sa')
    expect(formatDuration(0)).toBe('0 dk')
    expect(formatDuration(-5)).toBe('0 dk')
  })

  it('formats dates and times', () => {
    const d = new Date(2026, 11, 17, 14, 30)
    expect(formatDayLong(d)).toBe('17 Aralık Perşembe')
    expect(formatDateFull(d)).toBe('17 Aralık 2026')
    expect(formatDateTime(d)).toBe('17 Aralık 2026 14:30')
    expect(formatTime(d)).toBe('14:30')
  })

  it('formats storage sizes', () => {
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(1_536_000)).toBe('1,5 MB')
    expect(formatBytes(2_000)).toBe('2 KB')
    expect(formatBytes(3.2e9)).toBe('3,2 GB')
  })
})
