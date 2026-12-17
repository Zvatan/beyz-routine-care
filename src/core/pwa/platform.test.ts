import { afterEach, describe, expect, it } from 'vitest'
import { isIos, isStandalone, shouldShowInstallGate } from './platform'

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1'
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15'
const ANDROID = 'Mozilla/5.0 (Linux; Android 15) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36'

function fakeWindow(opts: { ua: string; touch?: number; standalone?: boolean; displayStandalone?: boolean }) {
  return {
    navigator: { userAgent: opts.ua, maxTouchPoints: opts.touch ?? 0, standalone: opts.standalone },
    matchMedia: (q: string) => ({ matches: q.includes('standalone') && !!opts.displayStandalone }),
  } as unknown as Window
}

describe('platform detection', () => {
  const g = globalThis as { localStorage?: unknown }
  afterEach(() => {
    delete g.localStorage
  })

  it('detects iOS, including iPadOS posing as a Mac', () => {
    expect(isIos(fakeWindow({ ua: IPHONE }).navigator)).toBe(true)
    expect(isIos(fakeWindow({ ua: MAC, touch: 5 }).navigator)).toBe(true)
    expect(isIos(fakeWindow({ ua: MAC }).navigator)).toBe(false)
    expect(isIos(fakeWindow({ ua: ANDROID, touch: 5 }).navigator)).toBe(false)
  })

  it('detects standalone via navigator.standalone or display-mode', () => {
    expect(isStandalone(fakeWindow({ ua: IPHONE, standalone: true }))).toBe(true)
    expect(isStandalone(fakeWindow({ ua: ANDROID, displayStandalone: true }))).toBe(true)
    expect(isStandalone(fakeWindow({ ua: IPHONE }))).toBe(false)
  })

  it('gates only iOS browser tabs without a bypass', () => {
    expect(shouldShowInstallGate(fakeWindow({ ua: IPHONE }))).toBe(true)
    expect(shouldShowInstallGate(fakeWindow({ ua: IPHONE, standalone: true }))).toBe(false)
    expect(shouldShowInstallGate(fakeWindow({ ua: ANDROID }))).toBe(false)
    g.localStorage = { getItem: () => '1' }
    expect(shouldShowInstallGate(fakeWindow({ ua: IPHONE }))).toBe(false)
  })
})
