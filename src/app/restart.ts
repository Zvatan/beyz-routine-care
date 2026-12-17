/**
 * Full reload into Today. Changing only the hash would not reload the document (and an open sheet's
 * history entry could even move it back), so the URL is replaced first and then reloaded.
 */
export function restartApp() {
  window.history.replaceState(null, '', `${import.meta.env.BASE_URL}#/`)
  window.location.reload()
}
