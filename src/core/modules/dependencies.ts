import { MODULES, getModule } from './registry'
import type { ModuleId } from './types'

/** Modules that must also be on when `id` is on (transitive). */
export function requiredBy(id: ModuleId): ModuleId[] {
  const out = new Set<ModuleId>()
  const visit = (m: ModuleId) => {
    for (const dep of getModule(m).dependsOn ?? []) {
      if (!out.has(dep)) {
        out.add(dep)
        visit(dep)
      }
    }
  }
  visit(id)
  return [...out]
}

/** Modules that depend on `id` (transitive) — they must go off when `id` goes off. */
export function dependentsOf(id: ModuleId): ModuleId[] {
  return MODULES.filter((m) => m.id !== id && requiredBy(m.id).includes(id)).map((m) => m.id)
}

/** The enabled set after turning `id` on: its dependencies come with it. */
export function enableWithDependencies(enabled: ReadonlySet<ModuleId>, id: ModuleId): Set<ModuleId> {
  return new Set([...enabled, id, ...requiredBy(id)])
}

/**
 * The enabled set after turning `id` off, plus the enabled modules that go off with it
 * (shown to the user before confirming: "Görevler kapanırsa Planlayıcı da kapanır").
 */
export function disableWithDependents(
  enabled: ReadonlySet<ModuleId>,
  id: ModuleId,
): { next: Set<ModuleId>; alsoDisabled: ModuleId[] } {
  const alsoDisabled = dependentsOf(id).filter((d) => enabled.has(d))
  const next = new Set(enabled)
  next.delete(id)
  for (const d of alsoDisabled) next.delete(d)
  return { next, alsoDisabled }
}
