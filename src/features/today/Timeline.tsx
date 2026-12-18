import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { formatTime } from '../../core/i18n/format'
import { openModuleSheet } from '../../core/modules/lights'
import { getModule } from '../../core/modules/registry'
import type { ModuleId, TimelineItem } from '../../core/modules/types'
import { SwipeRow } from '../../design/components/SwipeRow'
import { toast } from '../../design/components/toast'
import { cx } from '../../design/cx'
import { FAMILY } from '../../design/family'
import { ICON_SIZE, ICON_STROKE } from '../../design/icon'
import { MODULE_ICONS } from '../../design/moduleIcons'

function groupByHour(items: readonly TimelineItem[]): [hour: number, TimelineItem[]][] {
  const groups = new Map<number, TimelineItem[]>()
  for (const item of items) {
    const h = new Date(item.at).getHours()
    groups.set(h, [...(groups.get(h) ?? []), item])
  }
  return [...groups]
}

function Row({ item }: { item: TimelineItem }) {
  const { t } = useTranslation()
  const mod = getModule(item.moduleId)
  const Icon = MODULE_ICONS[mod.icon]
  const edit = item.edit
  const body = (
    <>
      <span className="w-12 shrink-0 font-rounded text-subhead font-semibold tabular text-ink-2">{formatTime(item.at)}</span>
      <span aria-hidden className={cx('flex size-8 shrink-0 items-center justify-center rounded-full', FAMILY[mod.family].fillBg)}>
        <Icon size={ICON_SIZE.s} strokeWidth={ICON_STROKE} className={FAMILY[mod.family].inkText} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-body text-ink">{item.title}</span>
        {item.detail && <span className="truncate text-footnote text-ink-2">{item.detail}</span>}
      </span>
    </>
  )
  const row = edit ? (
    <button type="button" onClick={() => openModuleSheet(item.moduleId, edit.sheet, edit.props)} className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-start active:bg-ink/5">
      {body}
    </button>
  ) : (
    <div className="flex min-h-14 items-center gap-3 px-4 py-2">{body}</div>
  )
  const remove = item.remove
  if (!remove) return row
  return (
    <SwipeRow
      deleteText={t('timeline.delete')}
      deleteLabel={t('timeline.deleteLabel', { title: item.title })}
      onDelete={async () => {
        const undo = await remove()
        toast(t('timeline.deleted', { title: item.title }), { action: { label: t('common.undo'), onPress: () => void undo() } })
      }}
    >
      {row}
    </SwipeRow>
  )
}

/**
 * Günün akışı (PRD X03): every record of the day in one chronological list, grouped by hour. Tap edits (the module's
 * own sheet), swipe left deletes with undo, chips filter by module.
 */
export function Timeline({ items, headingId }: { items: readonly TimelineItem[]; headingId?: string }) {
  const { t } = useTranslation()
  const [filter, setFilter] = useState<ModuleId | null>(null)
  const modules = [...new Set(items.map((i) => i.moduleId))]
  const active = filter && modules.includes(filter) ? filter : null
  const shown = active ? items.filter((i) => i.moduleId === active) : items

  if (items.length === 0) return <p className="rounded-md bg-surface px-4 py-4 text-callout text-ink-2">{t('timeline.empty')}</p>

  return (
    <div className="flex flex-col gap-3">
      {modules.length > 1 && (
        <div role="group" aria-label={t('timeline.filterLabel')} aria-describedby={headingId} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
          {[null, ...modules].map((id) => {
            const selected = active === id
            const family = id ? getModule(id).family : 'neutral'
            return (
              <button
                key={id ?? 'all'}
                type="button"
                aria-pressed={selected}
                onClick={() => setFilter(id)}
                className={cx(
                  'h-9 shrink-0 rounded-full px-4 text-subhead transition-colors duration-base',
                  !selected && 'bg-surface text-ink-2',
                  selected && id && cx('font-semibold', FAMILY[family].fillBg, FAMILY[family].inkText),
                  selected && !id && 'bg-accent-fill font-semibold text-accent',
                )}
              >
                {id ? t(`modules.names.${id}`) : t('timeline.all')}
              </button>
            )
          })}
        </div>
      )}
      <ol className="flex flex-col gap-3">
        {groupByHour(shown).map(([hour, group]) => (
          <li key={hour} className="flex flex-col gap-1">
            <h3 className="px-1 font-rounded text-footnote font-semibold tabular text-ink-3">{t('timeline.hour', { hour: String(hour).padStart(2, '0') })}</h3>
            <ul className="list-group overflow-hidden rounded-md bg-surface">
              {group.map((item) => (
                <li key={item.id} className="list-row">
                  <Row item={item} />
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </div>
  )
}
