/**
 * iOS Dynamic Type for the web (DESIGN_SYSTEM §3.2): an element styled with `font: -apple-system-body`
 * reports the body size for the user's text-size setting (17 px at the default "Large").
 * The ratio is written to --type-scale (clamped 0.88–1.6); every text token multiplies by it.
 * Other platforms keep 1. Real-device behaviour is verified in the Phase 0 device checks.
 */
const REFERENCE_BODY_PX = 17
const MIN_SCALE = 0.88
const MAX_SCALE = 1.6

export function clampTypeScale(ratio: number): number {
  if (!Number.isFinite(ratio) || ratio <= 0) return 1
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, Math.round(ratio * 100) / 100))
}

export function measureTypeScale(doc: Document = document): number {
  if (typeof CSS === 'undefined' || !CSS.supports('font', '-apple-system-body')) return 1
  const probe = doc.createElement('span')
  probe.setAttribute('aria-hidden', 'true')
  probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;font:-apple-system-body'
  probe.textContent = 'A'
  doc.body.append(probe)
  const size = Number.parseFloat(getComputedStyle(probe).fontSize)
  probe.remove()
  return clampTypeScale(size / REFERENCE_BODY_PX)
}

export function applyTypeScale(doc: Document = document) {
  doc.documentElement.style.setProperty('--type-scale', String(measureTypeScale(doc)))
}

/** Measure now and again whenever the app comes back to the foreground (the setting may have changed). */
export function installTypeScale() {
  applyTypeScale()
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') applyTypeScale()
  })
}
