import type { AppDB } from '../db/db'
import type { DashboardLayoutRecord, ModuleId, WidgetSize } from '../db/types'

export type WidgetSlot = DashboardLayoutRecord['widgets'][number]

/** A widget an enabled module offers (from its light). */
export interface AvailableWidget {
  type: string
  moduleId: ModuleId
  sizes: readonly WidgetSize[]
  defaultSize: WidgetSize
}

export interface ResolvedLayout {
  /** What Today shows, in order */
  visible: WidgetSlot[]
  /** Default widgets of modules never placed before: appended once and saved */
  toPlace: WidgetSlot[]
}

export const newSlot = (w: AvailableWidget): WidgetSlot => ({ instanceId: crypto.randomUUID(), widgetType: w.type, moduleId: w.moduleId, size: w.defaultSize })

/**
 * Today's widgets (PRD M02): the stored order minus widgets of modules that are off or types that no longer exist
 * (kept in storage, so turning a module back on restores them), a size the widget no longer supports falls back to its
 * default, and each enabled module never placed before gets its first widget once.
 */
export function resolveLayout(stored: Pick<DashboardLayoutRecord, 'widgets' | 'placedModules'> | undefined, available: readonly AvailableWidget[]): ResolvedLayout {
  const byType = new Map(available.map((w) => [w.type, w]))
  const visible: WidgetSlot[] = []
  for (const slot of stored?.widgets ?? []) {
    const def = byType.get(slot.widgetType)
    if (!def) continue
    visible.push(def.sizes.includes(slot.size) ? slot : { ...slot, size: def.defaultSize })
  }
  const placed = new Set<ModuleId>(stored?.placedModules ?? [])
  for (const slot of stored?.widgets ?? []) if (slot.moduleId) placed.add(slot.moduleId)
  const toPlace: WidgetSlot[] = []
  for (const w of available) {
    if (placed.has(w.moduleId)) continue
    placed.add(w.moduleId)
    toPlace.push(newSlot(w))
  }
  return { visible, toPlace }
}

/** Widgets the catalog offers: every available type not on Today yet (a closed module offers none). */
export function catalog(visible: readonly WidgetSlot[], available: readonly AvailableWidget[]): AvailableWidget[] {
  const shown = new Set(visible.map((s) => s.widgetType))
  return available.filter((w) => !shown.has(w.type))
}

/** Next size in the widget's own list (S → M → L → S). */
export function nextSize(current: WidgetSize, sizes: readonly WidgetSize[]): WidgetSize {
  const i = sizes.indexOf(current)
  return sizes[(i + 1) % sizes.length] ?? current
}

export async function getLayout(db: AppDB): Promise<DashboardLayoutRecord | undefined> {
  return db.dashboardLayouts.get('default')
}

/**
 * Writes the visible order. Slots of modules that are off stay stored after it, so turning a module back on restores
 * the user's arrangement; `remove` drops one slot for good (the catalog can add it again).
 */
export async function saveLayout(db: AppDB, visible: readonly WidgetSlot[], options: { remove?: string } = {}): Promise<void> {
  await db.transaction('rw', db.dashboardLayouts, async () => {
    const stored = await db.dashboardLayouts.get('default')
    const ids = new Set(visible.map((s) => s.instanceId))
    const all = [...visible, ...(stored?.widgets ?? []).filter((s) => !ids.has(s.instanceId))]
    // Counted before the removal: a module whose last widget is removed stays "placed"
    const placedModules = [...new Set([...(stored?.placedModules ?? []), ...all.flatMap((s) => (s.moduleId ? [s.moduleId] : []))])]
    const widgets = all.filter((s) => s.instanceId !== options.remove)
    if (stored) await db.dashboardLayouts.update('default', { widgets, placedModules })
    else await db.dashboardLayouts.add({ id: 'default', widgets, placedModules })
  })
}
