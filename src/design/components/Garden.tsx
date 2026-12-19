import { cx } from '../cx'
import { FAMILY } from '../family'
import { Bloom } from './Bloom'
import type { GardenColors } from './gardens'

/** Big, medium and small flower; each sits in the top-right corner of the large title (DESIGN_SYSTEM §7). */
const FLOWERS = [
  { box: 'size-20 -end-4 -top-1 rotate-12', heart: 'size-6' },
  { box: 'size-12 end-13 top-9 -rotate-12', heart: 'size-3.5' },
  { box: 'size-8 end-16 top-0 rotate-6', heart: 'size-2.5' },
] as const

/**
 * "Başlık bahçesi" (DESIGN_SYSTEM 2.1): three pop-coloured flowers beside a tab's large title. Decorative only —
 * static, not focusable, hidden from screen readers. The parent clips the overflow at the screen edge.
 */
export function Garden({ colors }: { colors: GardenColors }) {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-y-0 end-0 w-32">
      {FLOWERS.map((f, i) => (
        <span key={i} className={cx('absolute', f.box)}>
          <Bloom className="size-full" shape="blossom" fillClass={FAMILY[colors[i] ?? 'rose'].popFill}>
            <span className={cx('block rounded-full bg-surface', f.heart)} />
          </Bloom>
        </span>
      ))}
    </span>
  )
}
