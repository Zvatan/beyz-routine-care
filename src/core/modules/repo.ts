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
