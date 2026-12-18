import { Share, SquarePlus, Smartphone, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { setInstallBypass } from '../../core/pwa/platform'
import { Button } from '../../design/components/Button'
import { ICON_SIZE, ICON_STROKE } from '../../design/icon'

const STEPS: { key: 'install.step1' | 'install.step2' | 'install.step3'; icon: LucideIcon }[] = [
  { key: 'install.step1', icon: Share },
  { key: 'install.step2', icon: SquarePlus },
  { key: 'install.step3', icon: Smartphone },
]

/**
 * PRD §6.1 install gate: on iOS in a Safari tab, the app first explains Add to Home Screen, because
 * Safari and the Home Screen app do not share storage (R16).
 */
export function InstallGuide() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const appIcon = `${import.meta.env.BASE_URL}apple-touch-icon-180x180.png`

  return (
    <main className="mx-auto flex min-h-dvh max-w-150 flex-col gap-8 bg-bg px-4 pt-[calc(env(safe-area-inset-top)+40px)] pb-[max(24px,env(safe-area-inset-bottom))]">
      <div className="flex flex-col items-center gap-4 text-center">
        <img src={appIcon} alt="" width={88} height={88} className="size-22 rounded-md shadow-bar" />
        <h1 className="font-display text-title-1 text-ink">{t('install.title')}</h1>
        <p className="max-w-80 text-callout text-ink-2">{t('install.intro')}</p>
      </div>

      <ol className="flex flex-col overflow-hidden rounded-md bg-surface">
        {STEPS.map(({ key, icon: Icon }, i) => (
          <li key={key} className="list-row flex items-center gap-3 ps-4">
            <span
              aria-hidden
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent-fill font-display text-headline text-accent"
            >
              {i + 1}
            </span>
            <span className="list-row-body flex flex-1 items-center gap-3 py-3.5 pe-4">
              <span className="flex-1 text-body text-ink">{t(key)}</span>
              <Icon aria-hidden size={ICON_SIZE.l} strokeWidth={ICON_STROKE} className="shrink-0 text-accent" />
            </span>
          </li>
        ))}
      </ol>

      <p className="rounded-sm bg-sun-fill px-4 py-3 text-subhead text-sun-ink">{t('install.storageNote')}</p>

      <div className="mt-auto flex flex-col items-center gap-2">
        <Button
          variant="text"
          onClick={() => {
            setInstallBypass()
            navigate('/', { replace: true })
          }}
        >
          {t('install.tryInBrowser')}
        </Button>
        <p className="text-center text-footnote text-ink-3">{t('install.tryInBrowserNote')}</p>
      </div>
    </main>
  )
}
