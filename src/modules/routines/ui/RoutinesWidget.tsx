import { ListChecks, Play, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { openModuleSheet } from '../../../core/modules/lights'
import type { WidgetProps } from '../../../core/modules/types'
import { ProgressRing } from '../../../design/components/ProgressRing'
import { WidgetCard } from '../../../design/components/WidgetCard'
import { formatPercent } from '../../../core/i18n/format'
import { ICON_SIZE } from '../../../design/icon'
import { NS } from '../i18n'
import { TIME_FAMILY } from './shared'
import { useRoutinesDay } from './useRoutinesDay'

/** Bugün widget (PRD M02 catalogue "Rutin"): the next routine of the day with its progress and a start button. */
export default function RoutinesWidget({ size, dayKey }: WidgetProps) {
  const { t } = useTranslation(NS)
  const list = useRoutinesDay(dayKey)?.filter((x) => x.today)
  const next = list?.find((x) => !x.run?.completedAt)
  const family = next ? TIME_FAMILY[next.routine.timeOfDay] : 'sage'

  return (
    <WidgetCard family={family} icon={ListChecks} title={t('title')} to="/m/routines" size={size}>
      {!list ? null : next ? (
        <div className="flex flex-1 items-center gap-3">
          {size !== 'S' && (
            <ProgressRing
              value={next.progress.ratio}
              family={family}
              size="s"
              label={t('progress', { done: next.progress.done, total: next.progress.total })}
            >
              <span className="font-rounded text-caption font-semibold text-ink tabular">{formatPercent(next.progress.ratio)}</span>
            </ProgressRing>
          )}
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <p className="flex flex-col">
              <span className="truncate text-headline text-ink">{next.routine.name}</span>
              <span className="text-footnote text-ink-2 tabular">
                {next.time} · {t('progress', { done: next.progress.done, total: next.progress.total })}
              </span>
            </p>
            <button
              type="button"
              onClick={() => openModuleSheet('routines', 'run', { id: next.routine.id, dayKey })}
              className="flex h-10 items-center justify-center gap-1.5 self-start rounded-full bg-surface px-4 text-subhead font-semibold text-ink transition-transform duration-base ease-spring active:scale-95"
            >
              <Play aria-hidden size={ICON_SIZE.s} strokeWidth={2.5} />
              {next.progress.done ? t('continue') : t('start')}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col justify-between gap-2">
          <p className="text-subhead text-ink-2">{list.length ? t('widget.allDone') : t('widget.none')}</p>
          {!list.length && (
            <button
              type="button"
              onClick={() => openModuleSheet('routines', 'edit', {})}
              className="flex h-10 items-center justify-center gap-1 self-start rounded-full bg-surface px-4 text-subhead font-semibold text-ink"
            >
              <Plus aria-hidden size={ICON_SIZE.s} strokeWidth={2.5} />
              {t('add')}
            </button>
          )}
        </div>
      )}
    </WidgetCard>
  )
}
