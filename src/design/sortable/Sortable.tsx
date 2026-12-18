import { Accessibility, defaultPreset } from '@dnd-kit/dom'
import { DragDropProvider, type DragEndEvent, type DragOverEvent, type DragStartEvent } from '@dnd-kit/react'
import { isSortable, useSortable } from '@dnd-kit/react/sortable'
import { useMemo, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { cx } from '../cx'
import { moveItem } from './reorder'

interface SortableListProps<T extends string> {
  /** Keep stable (useMemo): a new array rebuilds the announcement plugin */
  ids: readonly T[]
  /** Spoken name of an item in the screen-reader announcements. Keep stable (useCallback). */
  itemLabel: (id: T) => string
  onReorder: (next: T[]) => void
  children: ReactNode
}

/**
 * Drag-to-reorder container (DESIGN_SYSTEM §9). dnd-kit's defaults already match the spec: touch starts after a
 * 250 ms press with 5 px tolerance (so it never fights scrolling), mouse after 5 px, and the keyboard sensor sorts
 * with space + arrows. Only the screen-reader texts are replaced with Turkish ones.
 */
export function SortableList<T extends string>({ ids, itemLabel, onReorder, children }: SortableListProps<T>) {
  const { t } = useTranslation()
  const labels = useMemo(() => new Map<string, string>(ids.map((id) => [id, itemLabel(id)])), [ids, itemLabel])

  // A stable array: DragDropProvider re-applies plugins whenever this value changes.
  const plugins = useMemo(() => {
    const name = (id: string | number) => labels.get(String(id)) ?? String(id)
    const total = labels.size
    const accessibility = Accessibility.configure({
      screenReaderInstructions: { draggable: t('sortable.instructions') },
      announcements: {
        dragstart: ({ operation: { source } }: DragStartEvent) =>
          source ? t('sortable.picked', { name: name(source.id) }) : undefined,
        dragover: ({ operation: { source } }: DragOverEvent) =>
          source && isSortable(source)
            ? t('sortable.moved', { name: name(source.id), position: source.index + 1, total })
            : undefined,
        dragend: ({ operation: { source }, canceled }: DragEndEvent) => {
          if (!source) return undefined
          if (canceled) return t('sortable.canceled', { name: name(source.id) })
          const position = isSortable(source) ? source.index + 1 : 1
          return t('sortable.dropped', { name: name(source.id), position, total })
        },
      },
    })
    return defaultPreset.plugins.map((plugin) => (plugin === Accessibility ? accessibility : plugin))
  }, [labels, t])

  return (
    <DragDropProvider
      plugins={plugins}
      onDragEnd={(event) => {
        if (event.canceled) return
        const { source } = event.operation
        if (!isSortable(source) || source.initialIndex === source.index) return
        onReorder(moveItem(ids, source.initialIndex, source.index))
      }}
    >
      {children}
    </DragDropProvider>
  )
}

interface SortableItemProps {
  id: string
  index: number
  className?: string
  children: ReactNode
}

/** A reorderable `<li>`: lifts a little (1.03 scale + floating shadow) while dragged (DESIGN_SYSTEM §9). */
export function SortableItem({ id, index, className, children }: SortableItemProps) {
  const { t } = useTranslation()
  const { ref, isDragging } = useSortable({ id, index })
  return (
    <li
      ref={ref}
      // dnd-kit only adds its English "draggable" when the attribute is missing
      aria-roledescription={t('sortable.roleDescription')}
      data-dragging={isDragging || undefined}
      className={cx(
        'transition-[scale,box-shadow] duration-fast ease-standard',
        isDragging && 'relative z-10 scale-103 shadow-bar',
        className,
      )}
    >
      {children}
    </li>
  )
}
