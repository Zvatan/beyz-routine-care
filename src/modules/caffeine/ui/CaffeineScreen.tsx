import { Coffee, CupSoda, Leaf, Plus, SlidersHorizontal, Zap, type LucideIcon } from 'lucide-react'
import { Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import { db } from '../../../core/db/db'
import { updateSettings } from '../../../core/db/repo'
import { useToday } from '../../../core/hooks/useToday'
import { formatTime } from '../../../core/i18n/format'
import { openModuleSheet } from '../../../core/modules/lights'
import { dayRange } from '../../../core/time'
import { Field, TextInput } from '../../../design/components/Field'
import { ListGroup, ListRow } from '../../../design/components/ListGroup'
import { Page } from '../../../design/components/Page'
import { SectionTitle } from '../../../design/components/SectionTitle'
import { SegmentedControl } from '../../../design/components/SegmentedControl'
import { toast } from '../../../design/components/toast'
import { ICON_SIZE } from '../../../design/icon'
import { addCaffeine } from '../data/repo'
import { HALF_LIFE_CHOICES_H } from '../domain/caffeine'
import { NS } from '../i18n'
import CaffeineWeek, { CaffeineCurve } from './CaffeineCharts'
import { useCaffeineDay } from './useCaffeineDay'

const ICONS: Record<string, LucideIcon> = { coffee: Coffee, leaf: Leaf, 'cup-soda': CupSoda, zap: Zap }
const LIMITS = ['200', '300', '400'] as const

/** Module screen: today (total, estimates, last-coffee time) → drinks → logs → curve → week → settings. */
export function CaffeineScreen() {
  const { t } = useTranslation(NS)
  const { t: tc } = useTranslation()
  const { dayKey, now, settings } = useToday()
  const day = useCaffeineDay(dayKey, now)
  const over = !!day && day.total > day.limit

  async function add(drinkId: string) {
    const drink = day?.drinks.find((d) => d.id === drinkId)
    if (!drink) return
    const r = await addCaffeine(db, drink, { source: 'manual', dailyLimitMg: day?.limit })
    const note = r.notes[0]
    toast(note ? t(`notes.${note}`) : t('added', { name: drink.name, mg: r.mg }), { action: { label: tc('common.undo'), onPress: () => void r.undo() } })
  }

  return (
    <Page title={t('title')} variant="sub" backLabel={tc('tabs.today')} backTo="/">
      <section className="flex flex-col gap-3 rounded-lg bg-sand-fill px-4 pt-5 pb-4">
        <span className="text-subhead font-semibold text-sand-ink">{t('today')}</span>
        <p className="flex items-baseline gap-2">
          <span className="font-display text-num-display-l text-ink">{t('mg', { value: day?.total ?? 0 })}</span>
          <span className="text-callout text-ink-2">{t('ofLimit', { limit: day?.limit ?? 400 })}</span>
        </p>
        {day && (
          <ul className="flex flex-col gap-1 text-subhead text-ink-2">
            <li>{t('remainingNow', { mg: day.remainingNow })}</li>
            <li>{t('atBedtime', { mg: day.atBedtime })}</li>
            <li className="font-semibold text-sand-ink">
              {now > day.cutoff ? t('cutoffPassed', { time: formatTime(day.cutoff) }) : t('cutoff', { time: formatTime(day.cutoff) })}
            </li>
            {over && <li className="font-semibold text-ink">{t('notes.dailyLimit')}</li>}
          </ul>
        )}
      </section>

      <section aria-labelledby="caffeine-drinks" className="flex flex-col gap-2">
        <SectionTitle id="caffeine-drinks">{t('add')}</SectionTitle>
        <div className="grid grid-cols-2 gap-2">
          {day?.drinks.map((d) => {
            const Icon = ICONS[d.icon] ?? Coffee
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => void add(d.id)}
                className="flex min-h-14 items-center gap-2 rounded-md bg-surface px-3 py-2 text-start transition-transform duration-base ease-spring active:scale-97"
              >
                <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sand-fill">
                  <Icon size={ICON_SIZE.m} strokeWidth={2} className="text-sand-ink" />
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-subhead font-semibold text-ink">{d.name}</span>
                  <span className="text-footnote text-ink-2">{t('mg', { value: d.mgPerServing })}</span>
                </span>
              </button>
            )
          })}
          <button type="button" onClick={() => openModuleSheet('caffeine', 'log')} className="flex min-h-14 items-center justify-center gap-2 rounded-md border-2 border-dashed border-hairline px-3 text-subhead font-semibold text-sand-ink">
            <Plus aria-hidden size={ICON_SIZE.s} strokeWidth={2.5} />
            {tc('common.more')}
          </button>
        </div>
      </section>

      <section aria-labelledby="caffeine-logs" className="flex flex-col gap-2">
        <SectionTitle id="caffeine-logs">{t('logs')}</SectionTitle>
        {day && day.logs.length === 0 ? (
          <p className="rounded-md bg-surface px-4 py-4 text-callout text-ink-2">{t('noLogs')}</p>
        ) : (
          <ul className="list-group overflow-hidden rounded-md bg-surface">
            {day?.logs.map((l) => (
              <ListRow key={l.id} icon={Coffee} family="sand" title={l.name} subtitle={t('mg', { value: l.mg })} value={formatTime(l.at)} onClick={() => openModuleSheet('caffeine', 'edit', { id: l.id })} />
            ))}
          </ul>
        )}
      </section>

      {day && (
        <Suspense fallback={null}>
          <CaffeineCurve doses={day.doses} from={dayRange(dayKey, settings.dayStartMinutes).start} bed={day.bed} halfLifeHours={day.halfLifeHours} />
          <CaffeineWeek dayKey={dayKey} />
        </Suspense>
      )}

      <ListGroup header={t('settings.title')} footer={t('info')}>
        <li className="list-row flex flex-col gap-2 px-4 py-3">
          <span className="text-body text-ink">{t('settings.halfLife')}</span>
          <SegmentedControl
            label={t('settings.halfLife')}
            value={String(settings.caffeine.halfLifeHours) as `${(typeof HALF_LIFE_CHOICES_H)[number]}`}
            onChange={(v) => void updateSettings(db, { caffeine: { ...settings.caffeine, halfLifeHours: Number(v) } })}
            options={HALF_LIFE_CHOICES_H.map((h) => ({ value: String(h) as `${typeof h}`, label: t('settings.halfLifeValue', { value: h }) }))}
          />
          <span className="text-footnote text-ink-3">{t('settings.halfLifeNote')}</span>
        </li>
        <li className="list-row flex flex-col gap-2 px-4 py-3">
          <span className="text-body text-ink">{t('settings.limit')}</span>
          <SegmentedControl
            label={t('settings.limit')}
            value={(LIMITS.find((l) => Number(l) === settings.caffeine.dailyLimitMg) ?? '400') as (typeof LIMITS)[number]}
            onChange={(v) => void updateSettings(db, { caffeine: { ...settings.caffeine, dailyLimitMg: Number(v) } })}
            options={LIMITS.map((l) => ({ value: l, label: t('mg', { value: l }) }))}
          />
        </li>
        <li className="list-row px-4 py-3">
          <Field label={t('settings.bedtime')}>
            {(id) => (
              <TextInput
                id={id}
                type="time"
                value={day?.bedtime ?? '23:00'}
                onChange={(e) => {
                  const bedtime = e.currentTarget.value
                  if (bedtime) void db.profile.get('profile').then((p) => db.profile.update('profile', { usualSleep: { wake: p?.usualSleep?.wake ?? '07:00', bedtime } }))
                }}
              />
            )}
          </Field>
        </li>
        <ListRow icon={SlidersHorizontal} family="sand" title={t('settings.drinks')} onClick={() => openModuleSheet('caffeine', 'drinks')} />
      </ListGroup>
    </Page>
  )
}
