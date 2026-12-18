/**
 * The app's one motif (DESIGN_SYSTEM §1, §5): a flower. Pure path builders, tested.
 * Angles are measured clockwise from 12 o'clock, like the dial.
 */

const f = (n: number) => n.toFixed(2)

/**
 * Closed flower outline: a circle whose radius waves `petals` times between `r` (petal tips) and
 * `r × (1 − depth)` (between petals). A petal points straight up.
 */
export function bloomPath(cx: number, cy: number, r: number, petals = 8, depth = 0.14, samples = petals * 12): string {
  const points: string[] = []
  for (let i = 0; i < samples; i++) {
    const a = (i / samples) * 2 * Math.PI
    const radius = r * (1 - (depth * (1 - Math.cos(petals * a))) / 2)
    points.push(`${f(cx + radius * Math.sin(a))} ${f(cy - radius * Math.cos(a))}`)
  }
  return `M ${points.join(' L ')} Z`
}

/**
 * One petal pointing up from the origin: a narrow base `r0` from the centre (half-width `base`), widening to
 * `half` and ending in a round tip exactly at `r1`. Rotate the containing group to place it.
 */
export function petalPath(r0: number, r1: number, base: number, half: number): string {
  const shoulder = r1 - half // centre of the round tip
  const c1 = r0 + (shoulder - r0) * 0.4
  const c2 = r0 + (shoulder - r0) * 0.5
  return [
    `M ${f(-base)} ${f(-r0)}`,
    `C ${f(-base)} ${f(-c1)} ${f(-half)} ${f(-c2)} ${f(-half)} ${f(-shoulder)}`,
    `A ${f(half)} ${f(half)} 0 0 1 ${f(half)} ${f(-shoulder)}`,
    `C ${f(half)} ${f(-c2)} ${f(base)} ${f(-c1)} ${f(base)} ${f(-r0)}`,
    'Z',
  ].join(' ')
}
