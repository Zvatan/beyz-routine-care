// Structure rules (ARCHITECTURE §4, DESIGN_SYSTEM §15, CLAUDE.md "Kod kuralları"). Runs in `npm run lint` and CI.
//
//  1. modules/<a> never imports modules/<b>          (cross-module calls go through core/modules actions)
//  2. core/* never imports modules/*, features/*, app/*
//  3. design/* never imports modules/*, features/*, app/*
//  4. no raw hex colours, px font sizes or arbitrary durations in components (.ts/.tsx outside design tokens)
//  5. no hard-coded user-facing text in code: Turkish letters in string literals / JSX text, or bare JSX text
//  6. heavy lazy-only libraries have one home: recharts → src/design/charts, @dnd-kit/* → src/design/sortable
//     (ARCHITECTURE §19; `npm run check:bundle` then proves they stayed out of the first bundle)
//
// Escape hatch for a deliberate exception: put `structure-ignore` in a comment on the same line.
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, resolve, dirname, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const SRC = join(ROOT, 'src')

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name)
    return statSync(p).isDirectory() ? walk(p) : [p]
  })
}

const files = walk(SRC).filter((f) => /\.(ts|tsx)$/.test(f) && !f.endsWith('.d.ts'))
const isTest = (f) => /\.test\.(ts|tsx)$/.test(f) || f.includes(`${sep}test${sep}`)
const rel = (f) => relative(SRC, f).split(sep).join('/')
const problems = []
const report = (file, line, rule, text) => problems.push(`${rel(file)}:${line}  [${rule}]  ${text.trim().slice(0, 120)}`)

/** Replaces comments with spaces (keeps line numbers and columns) so rules only see code. */
function stripComments(src) {
  let out = ''
  let i = 0
  let quote = null
  while (i < src.length) {
    const c = src[i]
    const n = src[i + 1]
    if (quote) {
      out += c
      if (c === '\\') {
        out += n ?? ''
        i += 2
        continue
      }
      if (c === quote) quote = null
      i++
      continue
    }
    if (c === '"' || c === "'" || c === '`') {
      quote = c
      out += c
      i++
      continue
    }
    if (c === '/' && n === '/') {
      while (i < src.length && src[i] !== '\n') {
        out += ' '
        i++
      }
      continue
    }
    if (c === '/' && n === '*') {
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) {
        out += src[i] === '\n' ? '\n' : ' '
        i++
      }
      out += '  '
      i += 2
      continue
    }
    out += c
    i++
  }
  return out
}

const layerOf = (f) => rel(f).split('/')[0]
const moduleOf = (f) => (rel(f).startsWith('modules/') ? rel(f).split('/')[1] : null)

const TURKISH = /[çğıöşüÇĞİÖŞÜ]/
const RAW_HEX = /(['"`\s[(:])#[0-9a-fA-F]{3,8}\b/
const PX_FONT = /text-\[\d+(\.\d+)?px\]|fontSize:\s*['"]?\d|font-size:\s*\d+px/
const ARBITRARY_DURATION = /duration-\[|transitionDuration:\s*['"]?\d|delay-\[/
/** Libraries that may only be imported inside their wrapper folder (rule 6) */
const LIBRARY_HOMES = [
  { pkg: /^recharts(\/|$)/, home: 'design/charts/' },
  { pkg: /^@dnd-kit\//, home: 'design/sortable/' },
]
const IMPORT_RE = /(?:import|export)[^'"]*?from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g

for (const file of files) {
  const raw = readFileSync(file, 'utf8')
  const code = stripComments(raw)
  const lines = code.split('\n')
  const rawLines = raw.split('\n')
  const ignored = (i) => rawLines[i]?.includes('structure-ignore')

  // ---- 1–3: import boundaries ----
  for (const m of code.matchAll(IMPORT_RE)) {
    const spec = m[1] ?? m[2]
    if (spec && !spec.startsWith('.')) {
      const home = LIBRARY_HOMES.find((l) => l.pkg.test(spec))?.home
      const line = code.slice(0, m.index).split('\n').length
      if (home && !rel(file).startsWith(home) && !ignored(line - 1)) report(file, line, 'library-home', `${spec} may only be imported in src/${home}`)
      continue
    }
    if (!spec) continue
    const target = resolve(dirname(file), spec)
    if (!target.startsWith(SRC)) continue
    const line = code.slice(0, m.index).split('\n').length
    if (ignored(line - 1)) continue
    const from = layerOf(file)
    const to = layerOf(target)
    const fromMod = moduleOf(file)
    const toMod = moduleOf(target)
    if (fromMod && toMod && fromMod !== toMod) report(file, line, 'module-boundary', `modules/${fromMod} imports modules/${toMod}`)
    if ((from === 'core' || from === 'design') && ['modules', 'features', 'app'].includes(to)) {
      report(file, line, 'layering', `${from}/* imports ${to}/*`)
    }
  }

  if (isTest(file)) continue

  lines.forEach((line, i) => {
    if (ignored(i)) return
    // ---- 4: tokens only ----
    if (RAW_HEX.test(line)) report(file, i + 1, 'raw-hex', line)
    if (PX_FONT.test(line)) report(file, i + 1, 'px-font', line)
    if (ARBITRARY_DURATION.test(line)) report(file, i + 1, 'arbitrary-duration', line)
    // ---- 5: user-facing text lives in i18n files ----
    if (TURKISH.test(line)) report(file, i + 1, 'plain-text', line)
    if (file.endsWith('.tsx')) {
      // JSX text node with a word in it: >Kaydet<  (expressions like >{t('x')}< are fine)
      // The `>` must not be the tail of an arrow (`=> new Map<string, …>` is code, not text)
      const jsxText = /(?<![=-])>\s*([A-Za-z][A-Za-z ,.!?'-]{2,})\s*</.exec(line)
      if (jsxText && !/=>|&&|\|\||\?\s|:\s/.test(jsxText[0])) report(file, i + 1, 'plain-text', line)
    }
  })
}

if (problems.length) {
  console.error(`Structure check: ${problems.length} problem(s)\n`)
  console.error(problems.join('\n'))
  process.exit(1)
}
console.log(`Structure check: ${files.length} files OK`)
