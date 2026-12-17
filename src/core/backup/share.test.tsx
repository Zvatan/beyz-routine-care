// DOM environment (anchor download); .tsx so it runs in the jsdom project
import { afterEach, describe, expect, it, vi } from 'vitest'
import { shareOrDownload } from './share'

const file = new File(['{}'], 'beyz-care-yedek-2026-12-17.json', { type: 'application/json' })

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function stubShare(share: () => Promise<void>, canShare = true) {
  vi.stubGlobal('navigator', { ...navigator, canShare: () => canShare, share })
}

describe('shareOrDownload', () => {
  it('uses the share sheet when files can be shared', async () => {
    const share = vi.fn(() => Promise.resolve())
    stubShare(share)
    expect(await shareOrDownload(file, 'Yedek')).toBe('shared')
    expect(share).toHaveBeenCalledWith({ files: [file], title: 'Yedek' })
  })

  it('reports a cancelled share sheet', async () => {
    stubShare(() => Promise.reject(new DOMException('cancel', 'AbortError')))
    expect(await shareOrDownload(file, 'Yedek')).toBe('cancelled')
  })

  it('falls back to a download link', async () => {
    stubShare(() => Promise.reject(new DOMException('no gesture', 'NotAllowedError')))
    URL.createObjectURL = vi.fn(() => 'blob:x')
    URL.revokeObjectURL = vi.fn()
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    expect(await shareOrDownload(file, 'Yedek')).toBe('downloaded')
    expect(click).toHaveBeenCalledOnce()
    expect(document.querySelector('a[download]')).toBeNull()
  })
})
