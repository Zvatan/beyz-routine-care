/** Moves the item at `from` to `to`, shifting the others. Pure; an out-of-range index leaves the order unchanged. */
export function moveItem<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list]
  if (from === to || from < 0 || to < 0 || from >= next.length || to >= next.length) return next
  const [item] = next.splice(from, 1) as [T]
  next.splice(to, 0, item)
  return next
}
