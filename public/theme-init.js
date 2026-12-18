// Runs before first paint. Mirrors the theme setting from localStorage (written by the app) onto
// <html data-theme>. "system" follows prefers-color-scheme and keeps listening for changes.
;(function () {
  var KEY = 'beyz:theme'
  var root = document.documentElement
  var media = window.matchMedia('(prefers-color-scheme: dark)')
  function pref() {
    try {
      var v = localStorage.getItem(KEY)
      return v === 'light' || v === 'dark' ? v : 'system'
    } catch {
      return 'system'
    }
  }
  function apply() {
    var p = pref()
    var theme = p === 'system' ? (media.matches ? 'dark' : 'light') : p
    root.setAttribute('data-theme', theme)
    root.style.colorScheme = theme
    // Status bar / browser chrome follows the app theme, not only the system one
    var metas = document.querySelectorAll('meta[name="theme-color"]')
    for (var i = 0; i < metas.length; i++) {
      metas[i].removeAttribute('media')
      metas[i].setAttribute('content', theme === 'dark' ? '#1A0F1D' : '#FFF6F8')
    }
  }
  apply()
  media.addEventListener('change', apply)
  window.addEventListener('storage', function (e) {
    if (e.key === KEY) apply()
  })
  window.__beyzApplyTheme = apply
})()
