/** Platform checks for the install gate (PRD §6.1). Kept tiny and dependency-free. */

declare global {
  interface Navigator {
    /** iOS Safari: true when launched from the Home Screen */
    standalone?: boolean
  }
}

export function isStandalone(win: Window = window): boolean {
  return win.navigator.standalone === true || win.matchMedia('(display-mode: standalone)').matches
}

/** iPhone, iPod, or iPad (iPadOS reports itself as a Mac with touch). */
export function isIos(nav: Navigator = navigator): boolean {
  const ua = nav.userAgent
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && nav.maxTouchPoints > 1)
}

const BYPASS_KEY = 'beyz:installBypass'

/** The user chose "Yine de tarayıcıda dene". Remembered per browser (Safari and the Home Screen app have separate storage). */
export function hasInstallBypass(): boolean {
  try {
    return localStorage.getItem(BYPASS_KEY) === '1'
  } catch {
    return false
  }
}

export function setInstallBypass(): void {
  try {
    localStorage.setItem(BYPASS_KEY, '1')
  } catch {
    // private mode: the gate will show again next time, which is acceptable
  }
}

/** iOS in a Safari tab → show the Add to Home Screen guide first. Android/desktop browsers are free to use. */
export function shouldShowInstallGate(win: Window = window): boolean {
  return isIos(win.navigator) && !isStandalone(win) && !hasInstallBypass()
}
