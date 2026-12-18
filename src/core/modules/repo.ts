import type { AppDB } from '../db/db'
import { disableWithDependents, enableWithDependencies } from './dependencies'
import { MODULE_IDS, getModule } from './registry'
import type { ModuleId } from './types'

export async function getEnabledModuleIds(db: AppDB): Promise<Set<ModuleId>> {
  const rows = await db.modules.toArray()
  return new Set(rows.filter((r) => r.enabled && r.deletedAt == null).map((r) => r.id))
}

/**
 * Turns a module on or off, applying `dependsOn` both ways in one transaction.
 * Turning off only hides the module; its data stays (ARCHITECTURE §5).
 * Returns the ids whose state changed.
 */
export async function setModuleEnabled(db: AppDB, id: ModuleId, enabled: boolean, now = Date.now()): Promise<ModuleId[]> {
  return db.transaction('rw', db.modules, async () => {
    const current = await getEnabledModuleIds(db)
    const next = enabled ? enableWithDependencies(current, id) : disableWithDependents(current, id).next
    const changed = MODULE_IDS.filter((m) => current.has(m) !== next.has(m))
    for (const m of changed) {
      const on = next.has(m)
      const existing = await db.modules.get(m)
      if (existing) {
        await db.modules.update(m, on ? { enabled: true, enabledAt: now } : { enabled: false })
      } else {
        await db.modules.add({ id: m, enabled: on, ...(on ? { enabledAt: now } : {}), config: {} })
      }
    }
    return changed
  })
}

/** Permanently clears a module's tables (separate, confirmed action — PRD §12). */
export async function deleteModuleData(db: AppDB, id: ModuleId): Promise<void> {
  const tables = getModule(id).tables.map((name) => db.table(name))
  if (!tables.length) return
  await db.transaction('rw', tables, async () => {
    for (const t of tables) await t.clear()
  })
}

/** Module sets offered by onboarding (PRD M01 step 3). Skipping onboarding entirely means "health". */
export type ModulePreset = 'all' | 'health' | 'planning'

export function presetModules(preset: ModulePreset): ModuleId[] {
  if (preset === 'all') return [...MODULE_IDS]
  return MODULE_IDS.filter((id) => getModule(id).group === preset)
}

/** Which preset the enabled set is exactly, or null for a custom choice. */
export function matchPreset(enabled: ReadonlySet<ModuleId>): ModulePreset | null {
  for (const preset of ['all', 'health', 'planning'] as const) {
    const ids = presetModules(preset)
    if (ids.length === enabled.size && ids.every((id) => enabled.has(id))) return preset
  }
  return null
}

/** Enables exactly `ids` (plus what they depend on) and turns every other module off; data stays. */
export async function setEnabledModules(db: AppDB, ids: readonly ModuleId[], now = Date.now()): Promise<void> {
  await db.transaction('rw', db.modules, async () => {
    let target = new Set<ModuleId>()
    for (const id of ids) target = enableWithDependencies(target, id)
    const current = await getEnabledModuleIds(db)
    for (const m of MODULE_IDS) {
      const on = target.has(m)
      if (current.has(m) === on) continue
      const existing = await db.modules.get(m)
      if (existing) await db.modules.update(m, on ? { enabled: true, enabledAt: now } : { enabled: false })
      else await db.modules.add({ id: m, enabled: on, ...(on ? { enabledAt: now } : {}), config: {} })
    }
  })
}

/** Stores module settings such as the cycle onboarding answers (`modules.cycle.config`, DATABASE §3.1). */
export async function setModuleConfig(db: AppDB, id: ModuleId, config: Record<string, unknown>): Promise<void> {
  await db.transaction('rw', db.modules, async () => {
    const existing = await db.modules.get(id)
    if (existing) await db.modules.update(id, { config: { ...existing.config, ...config } })
    else await db.modules.add({ id, enabled: false, config })
  })
}
