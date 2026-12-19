import type { LucideProps } from 'lucide-react'
import { createElement } from 'react'
import { habitIcon } from './icons'

/** The habit's icon by its stored name (a lookup, not a component made during render). */
export function HabitIcon({ name, ...props }: LucideProps & { name: string }) {
  return createElement(habitIcon(name), props)
}
