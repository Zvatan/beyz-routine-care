import { GripVertical, MinusCircle, PlusCircle } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { catalog, newSlot, saveLayout, type WidgetSlot } from '../../core/dashboard/layout'
import { db } from '../../core/db/db'
import type { WidgetSize } from '../../core/db/types'
import { getModule } from '../../core/modules/registry'
import type { ModuleId } from '../../core/modules/types'
import { SegmentedControl } from '../../design/components/SegmentedControl'
import { toast } from '../../design/components/toast'
import { cx } from '../../design/cx'
import { FAMILY } from '../../design/family'
import { ICON_SIZE, ICON_STROKE } from '../../design/icon'
import { MODULE_ICONS } from '../../design/moduleIcons'
import { SortableItem, SortableList } from '../../design/sortable'
import type { Widgets } from './useWidgets'

/** Ignore taps right after the editor appears: the finger that long-pressed may still be lifting */
const ARM_MS = 350

function ModuleBadge({ moduleId }: { moduleId: ModuleId }) {
  const mod = getModule(moduleId)
  const Icon = MODULE_ICONS[mod.icon]
  return (
    <span aria-hidden className={cx('flex size-9 shrink-0 items-center justify-center rounded-full', FAMILY[mod.family].fillBg)}>
      <Icon size={ICON_SIZE.m} strokeWidth={ICON_STROKE} className={FAMILY[mod.family].inkText} />
    </span>
  )
}

/** Edit mode (PRD M02): drag to reorder (touch: hold the grip), size, remove with undo, add from the catalog. */
export default function WidgetEditor({ widgets }: { widgets: Widgets }) {
  const { t } = useTranslation()
  const [mountedAt] = useState(() => performance.now())
  const { visible, available } = widgets
  const ids = useMemo(() => visible.map((s) => s.instanceId), [visible])
  const bySlot = useMemo(() => new Map(visible.map((s) => [s.instanceId, s])), [visible])
  const name = useCallback((slot?: WidgetSlot) => (slot?.moduleId ? t(`modules.names.${slot.moduleId}`) : ''), [t])
  const itemLabel = useCallback((id: string) => name(bySlot.get(id)), [bySlot, name])
  const armed = () => performance.now() - mountedAt > ARM_MS

  const save = (next: WidgetSlot[], options?: { remove?: string }) => void saveLayout(db, next, options)

  function remove(slot: WidgetSlot) {
    if (!armed()) return
    const before = visible
    save(visible, { remove: slot.instanceId })
    toast(t('today.cardRemoved', { name: name(slot) }), { action: { label: t('common.undo'), onPress: () => save(before) } })
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="px-1 text-footnote text-ink-2">{t('today.dragHint')}</p>
      <SortableList ids={ids} itemLabel={itemLabel} onReorder={(next) => save(next.flatMap((id) => bySlot.get(id) ?? []))}>
        <ul className="list-group overflow-hidden rounded-md bg-surface">
          {visible.map((slot, index) => {
            const def = available.find((w) => w.type === slot.widgetType)
            return (
              <SortableItem key={slot.instanceId} id={slot.instanceId} index={index} className="list-row flex min-h-16 items-center gap-3 bg-surface ps-2 pe-2">
                <GripVertical aria-hidden size={ICON_SIZE.m} strokeWidth={ICON_STROKE} className="shrink-0 cursor-grab text-ink-3" />
                {slot.moduleId && <ModuleBadge moduleId={slot.moduleId} />}
                <span className="min-w-0 flex-1 truncate text-body text-ink">{name(slot)}</span>
                {def && def.sizes.length > 1 && (
                  <SegmentedControl<WidgetSize>
                    label={t('today.size')}
                    value={slot.size}
                    onChange={(size) => armed() && save(visible.map((s) => (s.instanceId === slot.instanceId ? { ...s, size } : s)))}
                    options={def.sizes.map((s) => ({ value: s, label: t(`today.sizes.${s}`) }))}
                  />
                )}
                <button
                  type="button"
                  aria-label={t('today.removeCard', { name: name(slot) })}
                  onClick={() => remove(slot)}
                  className="flex size-11 shrink-0 items-center justify-center rounded-full text-danger"
                >
                  <MinusCircle aria-hidden size={ICON_SIZE.l} strokeWidth={ICON_STROKE} />
                </button>
              </SortableItem>
            )
          })}
        </ul>
      </SortableList>

      <section aria-labelledby="card-catalog" className="flex flex-col gap-2">
        <h3 id="card-catalog" className="px-1 text-headline text-ink">
          {t('today.addCard')}
        </h3>
        {catalog(visible, available).length === 0 ? (
          <p className="rounded-md bg-surface px-4 py-3 text-callout text-ink-2">{t('today.catalogEmpty')}</p>
        ) : (
          <ul className="list-group overflow-hidden rounded-md bg-surface">
            {catalog(visible, available).map((w) => (
              <li key={w.type} className="list-row">
                <button
                  type="button"
                  onClick={() => {
                    if (!armed()) return
                    save([...visible, newSlot(w)])
                    toast(t('today.cardAdded', { name: t(`modules.names.${w.moduleId}`) }))
                  }}
                  className="flex min-h-14 w-full items-center gap-3 px-3 text-start active:bg-ink/5"
                >
                  <ModuleBadge moduleId={w.moduleId} />
                  <span className="min-w-0 flex-1 text-body text-ink">{t(`modules.names.${w.moduleId}`)}</span>
                  <PlusCircle aria-hidden size={ICON_SIZE.l} strokeWidth={ICON_STROKE} className="shrink-0 text-accent" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

