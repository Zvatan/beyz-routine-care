// Performance budget (ARCHITECTURE §19, ROADMAP Faz 1): the JS the first page waits for — the entry module and
// everything it modulepreloads — is ≤ 250 KB gzip, and Recharts / @dnd-kit live only in lazy chunks.
// Reads dist/ after `npm run build` (any BASE_PATH); exits 1 on a violation. Runs in CI after the build.
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'

const DIST = join(resolve(dirname(fileURLToPath(import.meta.url)), '..'), 'dist')
const BUDGET_KB = 250
/** String literals that survive minification and only exist in these libraries */
const LAZY_ONLY = [
  { name: 'Recharts', marker: /recharts-(?:cartesian|dot|text|legend|surface|wrapper)/ },
  { name: '@dnd-kit', marker: /dnd-kit-(?:announcement|description)/ },
]

if (!existsSync(join(DIST, 'index.html'))) {
  console.error('dist/index.html not found — run `npm run build` first.')
  process.exit(1)
}

const html = readFileSync(join(DIST, 'index.html'), 'utf8')
const urls = [
  ...html.matchAll(/<script\b[^>]*\btype="module"[^>]*\bsrc="([^"]+)"/g),
  ...html.matchAll(/<link\b[^>]*\brel="modulepreload"[^>]*\bhref="([^"]+)"/g),
].map((m) => m[1])
// "/beyz-routine-care/assets/index-x.js" → "assets/index-x.js"
const files = [...new Set(urls.map((u) => u.slice(u.indexOf('assets/'))))]

let failures = 0
let totalKb = 0
for (const file of files) {
  const code = readFileSync(join(DIST, file))
  // kB = 1000 bytes, zlib default level: about 1 % below Vite's build report (different deflate implementation)
  const kb = gzipSync(code).length / 1000
  totalKb += kb
  console.log(`${file.padEnd(40)} ${kb.toFixed(1).padStart(7)} kB gzip`)
  for (const { name, marker } of LAZY_ONLY) {
    if (marker.test(code.toString('utf8'))) {
      console.error(`FAIL  ${name} is in the first bundle (${file}); import it only from lazily loaded code`)
      failures++
    }
  }
}

const ok = totalKb <= BUDGET_KB
if (!ok) failures++
console.log(`\nFirst-page JS: ${totalKb.toFixed(1)} kB gzip (budget ${BUDGET_KB} kB) ${ok ? 'ok' : 'FAIL'}`)
process.exit(failures ? 1 : 0)
