import { Check, Link2, Plus } from 'lucide-react'
import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import { openModuleSheet } from '../../../core/modules/lights'
import type { DayKey } from '../../../core/time'
import { Bloom } from '../../../design/components/Bloom'
import { toast } from '../../../design/components/toast'
import { cx } from '../../../design/cx'
import { FAMILY } from '../../../design/family'
import { ICON_SIZE, ICON_STROKE } from '../../../design/icon'
import { setDayValue } from '../data/repo'
import { NS } from '../i18n'
import type { HabitView } from './useHabits'

const LONG_PRESS_MS = 500

/**
 * The habit's tick (PRD M06): yes/no toggles; a count adds one per tap until the target, then opens the amount sheet;
 * a duration always opens it. Long press opens the amount sheet too. A linked habit marks itself and is not tappable.
 * Done shows a flower in the habit's colour (DESIGN_SYSTEM 2.1).
 */
export function HabitCheck({ view, dayKey, size = 'l' }: { view: HabitView; dayKey: DayKey; size?: 'm' | 'l' }) {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const press = useRef<number | null>(null)
  const long = useRef(false)
  const { habit } = view
  const fam = FAMILY[habit.family]
  const done = view.status === 'done'
  const ratio = done ? 1 : Math.min(1, view.target ? view.value / view.target : 0)
  const box = size === 'l' ? 'size-13' : 'size-11'

  async function tap() {
    if (long.current) return
    if (habit.kind === 'duration' || (habit.kind === 'count' && done)) {
      openModuleSheet('habits', 'log', { id: habit.id, dayKey })
      return
    }
    const next = habit.kind === 'boolean' ? (done ? 0 : 1) : view.value + 1
    const undo = await setDayValue(db, habit, dayKey, next)
    if (next > view.value)
      toast(
        habit.kind === 'boolean'
          ? t('toast.checked', { name: habit.name })
          : t('toast.logged', { name: habit.name, value: `${next}/${view.target}` }),
        { action: { label: tc('common.undo'), onPress: () => void undo() } },
      )
  }

  if (view.linked) {
    return (
      <span
        role="img"
        aria-label={`${habit.name}: ${t(`status.${view.status}`)}`}
        className={cx('relative flex shrink-0 items-center justify-center', box)}
      >
        {done ? (
          <Bloom className="size-full" shape="blossom" fillClass={fam.popFill}>
            <Check aria-hidden size={ICON_SIZE.m} strokeWidth={3} className="text-on-pop" />
          </Bloom>
        ) : (
          <span className="flex size-full items-center justify-center rounded-full bg-surface">
            <Link2 aria-hidden size={ICON_SIZE.m} strokeWidth={ICON_STROKE} className={fam.inkText} />
          </span>
        )}
      </span>
    )
  }

  const label =
    habit.kind === 'boolean'
      ? done
        ? t('actions.uncheck', { name: habit.name })
        : t('actions.check', { name: habit.name })
      : habit.kind === 'count' && !done
        ? t('actions.add', { name: habit.name, amount: 1 })
        : t('actions.log')

  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={habit.kind === 'boolean' ? done : undefined}
      onClick={() => void tap()}
      onPointerDown={() => {
        long.current = false
        press.current = window.setTimeout(() => {
          long.current = true
          openModuleSheet('habits', 'log', { id: habit.id, dayKey })
        }, LONG_PRESS_MS)
      }}
      onPointerUp={() => press.current !== null && window.clearTimeout(press.current)}
      onPointerLeave={() => press.current !== null && window.clearTimeout(press.current)}
      onContextMenu={(e) => e.preventDefault()}
      className={cx(
        'relative flex shrink-0 items-center justify-center transition-transform duration-base ease-spring active:scale-92',
        box,
      )}
    >
      {done ? (
        <Bloom className="size-full" shape="blossom" fillClass={fam.popFill}>
          <Check aria-hidden size={ICON_SIZE.l} strokeWidth={3} className="text-on-pop" />
        </Bloom>
      ) : (
        <span className="relative flex size-full items-center justify-center rounded-full bg-surface">
          <svg aria-hidden viewBox="0 0 40 40" className="absolute inset-0 size-full -rotate-90">
            <circle cx="20" cy="20" r="17" fill="none" strokeWidth="3" className={fam.fillStroke} />
            {ratio > 0 && (
              <circle
                cx="20"
                cy="20"
                r="17"
                fill="none"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={`${ratio * 106.8} 106.8`}
                className={fam.inkStroke}
              />
            )}
          </svg>
          {habit.kind === 'boolean' ? (
            <Check aria-hidden size={ICON_SIZE.m} strokeWidth={2.5} className="text-ink-3" />
          ) : habit.kind === 'count' ? (
            <span className={cx('font-rounded text-caption font-bold tabular', fam.inkText)}>
              {view.value ? view.value : <Plus aria-hidden size={ICON_SIZE.s} strokeWidth={2.5} />}
            </span>
          ) : (
            <span className={cx('font-rounded text-caption font-bold tabular', fam.inkText)}>
              {view.value || <Plus aria-hidden size={ICON_SIZE.s} strokeWidth={2.5} />}
            </span>
          )}
        </span>
      )}
    </button>
  )
}
