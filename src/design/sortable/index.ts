/**
 * Drag-to-reorder (ARCHITECTURE §2, ADR-05): @dnd-kit/react behind our own components, so a pre-1.0 API change
 * touches only this folder. Import it only from lazily loaded code (widget edit mode, planner): dnd-kit must stay out
 * of the first bundle — `npm run check:bundle` fails the build if it does not.
 */
export { SortableItem, SortableList } from './Sortable'
export { moveItem } from './reorder'
