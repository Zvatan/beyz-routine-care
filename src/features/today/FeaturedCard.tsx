import { Moon, Sunrise, Sunset, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { ColorFamily } from '../../core/db/types'
import { formatDuration } from '../../core/i18n/format'
import { useModuleLights } from '../../core/modules/lights'
import { Button } from '../../design/components/Button'
import { toast } from '../../design/components/toast'
import { cx } from '../../design/cx'
import { FAMILY } from '../../design/family'
import { ICON_SIZE, ICON_STROKE } from '../../design/icon'
import { openCheckin } from '../checkin/store'
import type { Featured } from './featured'

function Card({ family, icon: Icon, title, body, action, onAction }: { family: ColorFamily; icon: LucideIcon; title: string; body: string; action: string; onAction: () => void }) {
  return (
    <section aria-label={title} className={cx('flex flex-col gap-3 rounded-lg p-4', FAMILY[family].fillBg)}>
      <div className="flex items-start gap-3">
        <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-full bg-surface">
          <Icon size={ICON_SIZE.l} strokeWidth={ICON_STROKE} className={FAMILY[family].inkText} />
        </span>
        <div className="flex min-w-0 flex-col">
          <h2 className="font-display text-title-3 text-ink">{title}</h2>
          <p className="text-subhead text-ink-2">{body}</p>
        </div>
      </div>
      <Button size="full" onClick={onAction}>
        {action}
      </Button>
    </section>
  )
}

/** Öne çıkan kart (X04): one card for this time of day. */
export function FeaturedCard({ featured }: { featured: Featured }) {
  const { t } = useTranslation()
  const { lights } = useModuleLights()
  if (!featured) return null

  if (featured.kind === 'checkin') {
    const morning = featured.checkin === 'morning'
    return (
      <Card
        family={morning ? 'sun' : 'lavender'}
        icon={morning ? Sunrise : Sunset}
        title={t(morning ? 'today.featured.morningTitle' : 'today.featured.eveningTitle')}
        body={t(morning ? 'today.featured.morningBody' : 'today.featured.eveningBody')}
        action={t(featured.started ? 'today.featured.resume' : 'today.featured.start')}
        onAction={() => openCheckin(featured.checkin)}
      />
    )
  }

  const toggle = lights.get('sleep')?.quickActions?.find((a) => a.id === 'sleep.toggle')
  if (!toggle) return null
  return (
    <Card
      family="lavender"
      icon={Moon}
      title={t('today.featured.bedtimeTitle', { duration: formatDuration(featured.minutesLeft) })}
      body={t('today.featured.bedtimeBody')}
      action={t('today.featured.bedtimeAction')}
      onAction={() =>
        void toggle.run().then((r) => {
          const undo = r?.undo
          if (r?.message) toast(r.message, undo ? { action: { label: t('common.undo'), onPress: () => void undo() } } : undefined)
        })
      }
    />
  )
}
