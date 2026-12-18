// Verifies WCAG 2.x contrast of the colour pairs listed in DESIGN_SYSTEM §2.5, reading the real values
// from src/design/tokens.css (light :root block and [data-theme='dark'] block). Exits 1 on any failure.
import { readFileSync } from 'node:fs'

const css = readFileSync(new URL('../src/design/tokens.css', import.meta.url), 'utf8')

function block(selectorRe) {
  const m = selectorRe.exec(css)
  if (!m) throw new Error(`Block not found: ${selectorRe}`)
  const start = css.indexOf('{', m.index) + 1
  let depth = 1
  let i = start
  while (depth && i < css.length) {
    if (css[i] === '{') depth++
    else if (css[i] === '}') depth--
    i++
  }
  const vars = {}
  for (const [, name, value] of css.slice(start, i - 1).matchAll(/--c-([\w-]+):\s*(#[0-9a-fA-F]{6})\s*;/g)) vars[name] = value
  return vars
}

const light = block(/^:root\s*\{/m)
const dark = { ...light, ...block(/^\[data-theme='dark'\]\s*\{/m) }

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

function ratio(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (l1 + 0.05) / (l2 + 0.05)
}

const FAMILIES = ['lavender', 'sage', 'sky', 'rose', 'sand', 'sun']
const TEXT = 4.5
const GRAPHIC = 3

/** [foreground, background, threshold, note] — DESIGN_SYSTEM §2.5 (design 2.0) */
const PAIRS = [
  ['ink', 'bg', TEXT],
  ['ink', 'surface', TEXT],
  ['ink-2', 'surface', TEXT],
  ['ink-2', 'bg', TEXT],
  ['ink-3', 'surface', TEXT],
  ['ink-3', 'bg', TEXT],
  // ink-3 is never used on surface-2; secondary text on inputs uses ink-2
  ['ink-2', 'surface-2', TEXT, 'placeholder / secondary text on inputs'],
  ['ink', 'surface-2', TEXT],
  ['accent', 'surface', TEXT, 'brand: links, back button, today'],
  ['accent', 'bg', TEXT],
  ['accent', 'accent-fill', TEXT, 'active tab, month buttons'],
  ['ink', 'accent-fill', TEXT],
  ['on-accent', 'accent', TEXT, 'primary button, Quick Add, selected day'],
  ['danger', 'surface', TEXT],
  ['warning', 'surface', TEXT],
  ['on-accent', 'danger', TEXT, 'destructive button'],
  ['on-accent', 'sage-ink', TEXT, 'swipe action'],
  ['bg', 'ink', TEXT, 'toast text'],
  ['accent-fill', 'ink', TEXT, 'toast action'],
  ['on-period', 'period', TEXT, 'logged period day'],
  ['surface', 'ink', TEXT, 'count badge on clustered dial markers'],
  ['surface', 'sky-ink', TEXT, 'water amount under the water, over-goal badge'],
  ...FAMILIES.flatMap((f) => [
    [`${f}-ink`, `${f}-fill`, TEXT, 'text / progress arc on pastel'],
    ['ink', `${f}-fill`, TEXT],
    ['ink-2', `${f}-fill`, TEXT, 'secondary text on a colour-blocked card'],
    [`${f}-ink`, 'surface', TEXT, 'icon / text on white (module card icon, pills)'],
    [`${f}-ink`, 'bg', TEXT],
    [`${f}-mid`, 'bg', GRAPHIC, 'chart series'],
    [`${f}-mid`, 'surface', GRAPHIC, 'chart series'],
    ['on-pop', `${f}-pop`, TEXT, 'icon / text on a pop shape'],
  ]),
]

let failures = 0
const rows = []
for (const [fg, bg, min, note = ''] of PAIRS) {
  for (const [theme, vars] of [
    ['light', light],
    ['dark', dark],
  ]) {
    if (!vars[fg] || !vars[bg]) throw new Error(`Missing token --c-${!vars[fg] ? fg : bg} (${theme})`)
    const r = ratio(vars[fg], vars[bg])
    const ok = r >= min
    if (!ok) failures++
    rows.push(`${ok ? 'ok  ' : 'FAIL'}  ${theme.padEnd(5)}  ${`${fg} / ${bg}`.padEnd(30)} ${r.toFixed(2).padStart(5)}  ≥ ${min}  ${note}`)
  }
}

console.log(rows.join('\n'))
console.log(`\n${PAIRS.length * 2} checks, ${failures} failed`)
process.exit(failures ? 1 : 0)
