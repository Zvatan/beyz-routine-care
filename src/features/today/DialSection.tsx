import { useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { formatDuration, formatPercent, formatTime, formatVolume } from '../../core/i18n/format'
import { openModuleSheet, useModuleLights } from '../../core/modules/lights'
import type { WriteResult } from '../../core/nlp/types'
import { toast } from '../../design/components/toast'
import { LiquidText } from '../../design/components/WaterVessel'
import { cx } from '../../design/cx'
import { dayElapsed, MINUTES_PER_DAY } from '../../design/dial/geometry'
import { RhythmDial } from '../../design/dial/RhythmDial'
import type { DialLayers } from './useDayLayers'

/** Long press on the water centre opens the amount sheet (DESIGN_SYSTEM §6.2) */
const LONG_PRESS_MS = 500

function report(t: (k: 'common.undo') => string, result: WriteResult | void) {
  if (!result?.message) return
  const undo = result.undo
  toast(result.message, undo ? { action: { label: t('common.undo'), onPress: () => void undo() } } : undefined)
}

/** Water centre: tap adds the default glass, a long press opens the amount sheet. A real button, labelled. */
function WaterCentre({ water, rise }: { water: { ml: number; goalMl: number }; rise: boolean }) {
  const { t } = useTranslation()
  const { lights } = useModuleLights()
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const longPressed = useRef(false)
  const glass = lights.get('water')?.quickActions?.find((a) => a.id === 'water.default')

  const clear = () => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
  }
  return (
    <button
      type="button"
      aria-label={t('today.dialWaterAdd', { action: glass?.label() ?? '' })}
      onPointerDown={() => {
        longPressed.current = false
        timer.current = setTimeout(() => {
          longPressed.current = true
          openModuleSheet('water', 'add')
        }, LONG_PRESS_MS)
      }}
      onPointerUp={clear}
      onPointerLeave={clear}
      onPointerCancel={clear}
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => {
        if (longPressed.current) return
        if (glass) void glass.run().then((r) => report(t, r))
      }}
      className="pointer-events-auto flex size-[36%] select-none flex-col items-center justify-center rounded-full text-center [-webkit-touch-callout:none]"
    >
      <LiquidText level={water.ml / Math.max(1, water.goalMl)} rise={rise}>
        {(over) => (
          <>
            <span className={cx('font-display text-dial-value font-semibold tabular', over ? 'text-surface' : 'text-ink')}>
              {formatVolume(water.ml)}
            </span>
            <span className={cx('text-dial-note tabular', over ? 'text-surface' : 'text-ink-2')}>
              {t('today.dialWaterOf', { goal: formatVolume(water.goalMl) })}
            </span>
          </>
        )}
      </LiquidText>
    </button>
  )
}

/** The flower, its centre, and the line under it (DESIGN_SYSTEM §6). */
export function DialSection({
  now,
  dayStart,
  bloom,
  layers,
  onDetails,
}: {
  now: Date
  dayStart: number
  bloom: boolean
  layers: DialLayers | undefined
  onDetails: () => void
}) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const minutes = now.getHours() * 60 + now.getMinutes()
  const elapsed = dayElapsed(minutes, dayStart)
  const time = formatTime(now)
  const label = [t('today.dialLabel', { time, percent: formatPercent(elapsed) }), ...(layers?.summaries ?? [])].join(' ')
  const water = layers?.water ?? null

  return (
    <section className="flex flex-col items-center gap-2">
      <RhythmDial
        minutes={minutes}
        dayStartMinutes={dayStart}
        bloom={bloom}
        label={label}
        sleptMask={layers?.sleptMask}
        markers={layers?.markers}
        cycle={layers?.cycle ?? null}
        waterLevel={water ? water.ml / Math.max(1, water.goalMl) : null}
        onFlowerTap={onDetails}
        onSleepTap={() => navigate('/m/sleep')}
      >
        {water ? (
          <WaterCentre water={water} rise={bloom} />
        ) : (
          <span aria-hidden className="font-display text-dial-time font-semibold tabular text-sun-ink">
            {time}
          </span>
        )}
      </RhythmDial>
      <p className="text-subhead text-ink-2 tabular">
        {t('today.dialDayLeft', { duration: formatDuration((1 - elapsed) * MINUTES_PER_DAY) })}
      </p>
      <button type="button" onClick={onDetails} className="min-h-11 rounded-full px-4 text-subhead font-semibold text-accent">
        {t('today.dialDetails')}
      </button>
    </section>
  )
}
