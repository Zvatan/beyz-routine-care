import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronLeft, Flower2, Sparkles } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { reportError } from '../../app/errorReporting'
import { db } from '../../core/db/db'
import { setMeta } from '../../core/db/repo'
import { useModuleLights } from '../../core/modules/lights'
import { getEnabledModuleIds, presetModules, setEnabledModules } from '../../core/modules/repo'
import { requestPersistenceOnce } from '../../core/pwa'
import { Bloom } from '../../design/components/Bloom'
import { Button } from '../../design/components/Button'
import { Skeleton } from '../../design/components/Skeleton'
import { ICON_SIZE, ICON_STROKE } from '../../design/icon'
import { BasicsFields, GoalsField, NameField, RhythmFields } from '../profile/ProfileFields'
import { useProfile } from '../profile/profileData'
import { CycleStep, ExpectationsStep, ModulesStep, SetupStep } from './steps'

const STEPS = ['welcome', 'name', 'modules', 'basics', 'rhythm', 'goals', 'cycle', 'setup', 'expectations', 'done'] as const
type Step = (typeof STEPS)[number]

/**
 * Kişiselleştirilmiş onboarding (PRD M01): ten short steps, every one skippable, answers saved as they are given
 * (so leaving halfway keeps them). The cycle step appears only with the cycle module, the setup step only when an
 * enabled module has something to set up. Skipping everything starts with the "Sağlık" module set.
 */
export function Onboarding() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const profile = useProfile()
  const enabled = useLiveQuery(() => getEnabledModuleIds(db), [])
  const { lights } = useModuleLights()
  const [index, setIndex] = useState(0)
  const heading = useRef<HTMLHeadingElement>(null)
  const presetOffered = useRef(false)

  const hasSetup = [...lights.values()].some((l) => l.setup)
  const steps = STEPS.filter((s) => (s !== 'cycle' || !!enabled?.has('cycle')) && (s !== 'setup' || hasSetup))
  const step: Step = steps[Math.min(index, steps.length - 1)] ?? 'welcome'
  const isLast = step === 'done'

  // Arriving at the module choice with nothing on: start from the "Sağlık" set (the skip-all default), editable
  useEffect(() => {
    if (step !== 'modules' || presetOffered.current || !enabled) return
    presetOffered.current = true
    if (enabled.size === 0) void setEnabledModules(db, presetModules('health'))
  }, [step, enabled])

  // Each step announces itself: focus moves to its heading
  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [step])

  async function finish(skippedAll = false) {
    if (skippedAll && (await getEnabledModuleIds(db)).size === 0) await setEnabledModules(db, presetModules('health'))
    await setMeta(db, 'onboardingCompletedAt', Date.now())
    requestPersistenceOnce(db).catch((e: unknown) => reportError(e, 'persist'))
    navigate('/', { replace: true })
  }

  const next = () => (isLast ? void finish() : setIndex(Math.min(index + 1, steps.length - 1)))
  const title = t(`onboarding.${step}.title`)
  const body = step === 'welcome' || step === 'expectations' || step === 'done' ? null : t(`onboarding.${step}.body`)

  return (
    <div className="mx-auto flex min-h-dvh max-w-150 flex-col px-4 pt-safe pb-safe">
      <header className="flex h-14 items-center gap-3">
        {index > 0 && !isLast ? (
          <button type="button" onClick={() => setIndex(index - 1)} className="-ms-2 flex h-11 items-center gap-1 rounded-full pe-3 ps-1 text-body text-accent">
            <ChevronLeft aria-hidden size={ICON_SIZE.l} strokeWidth={ICON_STROKE} />
            {t('onboarding.back')}
          </button>
        ) : (
          <span className="h-11" />
        )}
        <div role="img" aria-label={t('onboarding.progress', { current: index + 1, total: steps.length })} className="flex flex-1 items-center gap-1">
          {steps.map((s, i) => (
            <span key={s} className={i <= index ? 'h-1.5 flex-1 rounded-full bg-accent' : 'h-1.5 flex-1 rounded-full bg-surface-2'} />
          ))}
        </div>
      </header>

      <main className="flex flex-1 flex-col gap-5 pt-4 pb-6">
        {(step === 'welcome' || step === 'done') && (
          <Bloom className="size-24 self-start" fillClass={step === 'done' ? 'fill-sage-pop' : 'fill-accent'}>
            {step === 'done' ? (
              <Sparkles aria-hidden size={ICON_SIZE.xl} strokeWidth={2.25} className="text-on-pop" />
            ) : (
              <Flower2 aria-hidden size={ICON_SIZE.xl} strokeWidth={2.25} className="text-on-accent" />
            )}
          </Bloom>
        )}
        <div className="flex flex-col gap-2">
          <h1 ref={heading} tabIndex={-1} className="font-display text-large-title text-ink outline-none">
            {title}
          </h1>
          {body && <p className="text-callout text-ink-2">{body}</p>}
        </div>

        {step === 'welcome' && (
          <>
            <p className="text-body text-ink-2">{t('onboarding.welcome.body')}</p>
            <p className="rounded-md bg-lavender-fill px-4 py-3 text-callout font-semibold text-lavender-ink">{t('onboarding.welcome.privacy')}</p>
          </>
        )}
        {step === 'done' && <p className="text-body text-ink-2">{t('onboarding.done.body')}</p>}
        {step === 'modules' && <ModulesStep />}
        {step === 'cycle' && <CycleStep />}
        {step === 'setup' && <SetupStep />}
        {step === 'expectations' && <ExpectationsStep />}
        {(step === 'name' || step === 'basics' || step === 'rhythm' || step === 'goals') &&
          (!profile ? (
            <Skeleton />
          ) : step === 'name' ? (
            <div className="rounded-md bg-surface p-4">
              <NameField profile={profile} />
            </div>
          ) : step === 'basics' ? (
            <BasicsFields profile={profile} />
          ) : step === 'rhythm' ? (
            <RhythmFields profile={profile} />
          ) : (
            <GoalsField profile={profile} />
          ))}
      </main>

      <footer className="sticky bottom-0 flex flex-col gap-2 bg-bg pt-2 pb-4">
        <Button size="full" onClick={next}>
          {step === 'welcome' ? t('onboarding.welcome.start') : isLast ? t('onboarding.done.finish') : t('onboarding.next')}
        </Button>
        {step === 'welcome' ? (
          <Button size="full" variant="text" onClick={() => void finish(true)}>
            {t('onboarding.skipAll')}
          </Button>
        ) : (
          !isLast && (
            <Button size="full" variant="text" onClick={next}>
              {t('onboarding.skip')}
            </Button>
          )
        )}
      </footer>
    </div>
  )
}
