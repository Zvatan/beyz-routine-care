import { Sparkles } from 'lucide-react'
import { useDeferredValue, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { useClock, useSettings } from '../../core/hooks/useToday'
import { useModuleLights } from '../../core/modules/lights'
import { getModule } from '../../core/modules/registry'
import type { ModuleId } from '../../core/modules/types'
import { buildInput, parseQuickAdd } from '../../core/nlp/parse'
import type { NlpIntent, WriteResult } from '../../core/nlp/types'
import { Button } from '../../design/components/Button'
import { Sheet } from '../../design/components/Sheet'
import { toast } from '../../design/components/toast'
import { cx } from '../../design/cx'
import { FAMILY } from '../../design/family'
import { ICON_SIZE, ICON_STROKE } from '../../design/icon'
import { MODULE_ICONS } from '../../design/moduleIcons'

const RECENT_KEY = 'beyz:quickAddRecent'

/** Recently used shortcuts first — a per-device UI convenience in localStorage (never user data). */
function readRecent(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]')
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}
function pushRecent(id: string) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify([id, ...readRecent().filter((x) => x !== id)].slice(0, 6)))
  } catch {
    // storage unavailable: order stays as registered
  }
}

const EXAMPLE_MODULES = ['water', 'sleep', 'caffeine', 'mood'] as const satisfies readonly ModuleId[]

function ModuleChip({ moduleId, children }: { moduleId: ModuleId; children: string }) {
  const mod = getModule(moduleId)
  return <span className={cx('rounded-full px-3 py-1.5 text-subhead font-semibold', FAMILY[mod.family].fillBg, FAMILY[mod.family].inkText)}>{children}</span>
}

/**
 * Hızlı Ekle (PRD X02): type in Turkish, see what will be saved as chips, confirm. Nothing is saved silently; every save
 * offers undo. Below, one-tap shortcuts of the enabled modules.
 */
export function QuickAddSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { lights, enabled } = useModuleLights()
  const settings = useSettings()
  const now = useClock()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const query = useDeferredValue(text)
  const [recent] = useState(readRecent)

  const matchers = useMemo(() => [...lights.values()].flatMap((l) => l.nlpMatchers ?? []), [lights])
  const intents = useMemo(() => parseQuickAdd(query, now, settings.dayStartMinutes, matchers), [query, now, settings.dayStartMinutes, matchers])
  const looksDated = useMemo(() => !!query.trim() && buildInput(query, now, settings.dayStartMinutes).when !== null, [query, now, settings.dayStartMinutes])
  const actions = useMemo(() => {
    const all = [...lights.entries()].flatMap(([moduleId, l]) => (l.quickActions ?? []).map((a) => ({ ...a, moduleId })))
    return all.sort((a, b) => {
      const ra = recent.indexOf(a.id)
      const rb = recent.indexOf(b.id)
      return (ra < 0 ? 99 : ra) - (rb < 0 ? 99 : rb)
    })
  }, [lights, recent])
  const [best, ...others] = intents

  function report(result: WriteResult | void) {
    if (result?.message) {
      const undo = result.undo
      toast(result.message, undo ? { action: { label: t('common.undo'), onPress: () => void undo() } } : undefined)
    }
  }

  async function save(intent: NlpIntent) {
    setBusy(true)
    try {
      report(await intent.save())
      setText('')
      onClose()
    } finally {
      setBusy(false)
    }
  }

  async function run(action: (typeof actions)[number]) {
    pushRecent(action.id)
    onClose()
    report(await action.run())
  }

  return (
    <Sheet open={open} onClose={onClose} title={t('quickAdd.title')} detent="large">
      <div className="flex flex-col gap-5">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (best && !busy) void save(best)
          }}
          className="flex flex-col gap-3"
        >
          <label className="sr-only" htmlFor="quick-add-input">
            {t('quickAdd.inputLabel')}
          </label>
          <input
            id="quick-add-input"
            value={text}
            onChange={(e) => setText(e.currentTarget.value)}
            placeholder={t('quickAdd.placeholder')}
            autoComplete="off"
            autoCorrect="off"
            enterKeyHint="done"
            className="h-13 w-full rounded-full bg-surface-2 px-5 text-ink placeholder:text-ink-2"
          />

          {best && (
            <section aria-live="polite" className="flex flex-col gap-3 rounded-md bg-surface-2 p-3">
              <span className="text-footnote font-semibold text-ink-2">{t('quickAdd.preview')}</span>
              <div className="flex flex-wrap gap-2">
                {best.chips.map((c, i) => (i === 0 ? <ModuleChip key={c} moduleId={best.moduleId}>{c}</ModuleChip> : <span key={`${i}-${c}`} className="rounded-full bg-surface px-3 py-1.5 text-subhead text-ink">{c}</span>))}
              </div>
              <Button type="submit" size="full" disabled={busy}>
                {t('quickAdd.save')}
              </Button>
              {others.length > 0 && (
                <div className="flex flex-col gap-1.5">
                  <span className="text-footnote text-ink-2">{t('quickAdd.alternatives')}</span>
                  {others.map((o) => (
                    <button key={o.kind} type="button" onClick={() => void save(o)} className="flex flex-wrap items-center gap-1.5 rounded-sm px-1 py-1.5 text-start text-subhead text-ink active:bg-surface">
                      {o.chips.join(' · ')}
                    </button>
                  ))}
                </div>
              )}
            </section>
          )}
          {!best && query.trim() && (
            <p aria-live="polite" className="rounded-md bg-surface-2 px-4 py-3 text-subhead text-ink-2">
              {looksDated ? t('quickAdd.taskLater') : t('quickAdd.notUnderstood')}
            </p>
          )}
        </form>

        {actions.length > 0 ? (
          <section aria-labelledby="qa-actions" className="flex flex-col gap-2.5">
            <h3 id="qa-actions" className="text-headline text-ink">
              {t('quickAdd.actions')}
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {actions.map((a) => {
                const mod = getModule(a.moduleId)
                const Icon = MODULE_ICONS[mod.icon]
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => void run(a)}
                    className={cx('flex min-h-14 items-center gap-2 rounded-md px-3 py-2 text-start transition-transform duration-base ease-spring active:scale-97', FAMILY[mod.family].fillBg)}
                  >
                    <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface">
                      <Icon size={ICON_SIZE.s} strokeWidth={ICON_STROKE} className={FAMILY[mod.family].inkText} />
                    </span>
                    <span className={cx('min-w-0 text-subhead font-semibold', FAMILY[mod.family].inkText)}>{a.label()}</span>
                  </button>
                )
              })}
            </div>
          </section>
        ) : (
          enabled.size === 0 && (
            <div className="flex flex-col items-start gap-2 rounded-md bg-surface-2 p-4">
              <p className="text-subhead text-ink-2">{t('quickAdd.noModules')}</p>
              <Button
                variant="text"
                className="px-0"
                onClick={() => {
                  onClose()
                  navigate('/profile/modules')
                }}
              >
                {t('quickAdd.chooseModules')}
              </Button>
            </div>
          )
        )}

        <section aria-labelledby="qa-examples" className="flex flex-col gap-2.5">
          <h3 id="qa-examples" className="flex items-center gap-1.5 text-headline text-ink">
            <Sparkles aria-hidden size={ICON_SIZE.s} strokeWidth={ICON_STROKE} className="text-accent" />
            {t('quickAdd.examplesTitle')}
          </h3>
          <ul className="flex flex-wrap gap-2">
            {EXAMPLE_MODULES.map((id) => {
              const mod = getModule(id)
              const Icon = MODULE_ICONS[mod.icon]
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => setText(t(`quickAdd.examples.${id}`))}
                    className={cx('flex items-center gap-2 rounded-full py-2 ps-3 pe-4 text-subhead', FAMILY[mod.family].fillBg, FAMILY[mod.family].inkText)}
                  >
                    <Icon aria-hidden size={ICON_SIZE.s} strokeWidth={ICON_STROKE} className="shrink-0" />
                    {t(`quickAdd.examples.${id}`)}
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      </div>
    </Sheet>
  )
}
