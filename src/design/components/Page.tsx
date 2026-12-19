import { ChevronLeft } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { cx } from '../cx'
import { ICON_SIZE, ICON_STROKE } from '../icon'
import { Garden } from './Garden'
import type { GardenColors } from './gardens'

interface PageProps {
  /** Navigation title: the collapsed inline title, and the large title unless `largeTitle` is given */
  title: string
  /** Large title text when it differs from the navigation title (Today greets: "Günaydın") */
  largeTitle?: string
  /** Small line under the large title (e.g. today's date) */
  subtitle?: string
  /**
   * Tab roots show a 36 pt display-face large title that collapses into a 17 pt inline title on scroll.
   * Sub-pages show the inline title only, with a back button (standalone mode has no browser back).
   */
  variant?: 'tab' | 'sub'
  /** Label of the back button, usually the parent page's title */
  backLabel?: string
  /** Where back goes when there is no in-app history (deep link / cold start) */
  backTo?: string
  actions?: ReactNode
  /** Tab roots: the three flower colours of the title garden (DESIGN_SYSTEM 2.1 "Başlık bahçesi") */
  garden?: GardenColors
  children: ReactNode
}

/** Large-title header + content column (DESIGN_SYSTEM §7, §4.3). The document is the scroller. */
export function Page({ title, largeTitle, subtitle, variant = 'tab', backLabel, backTo = '/', actions, garden, children }: PageProps) {
  const navigate = useNavigate()
  const largeTitleRef = useRef<HTMLHeadingElement>(null)
  const [collapsed, setCollapsed] = useState(variant === 'sub')

  useEffect(() => {
    const el = largeTitleRef.current
    if (variant !== 'tab' || !el) return
    const io = new IntersectionObserver(([entry]) => setCollapsed(!entry?.isIntersecting), {
      rootMargin: '-52px 0px 0px 0px',
    })
    io.observe(el)
    return () => io.disconnect()
  }, [variant])

  function goBack() {
    // React Router stores its history index in history.state.idx; 0 means this is the first entry.
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0
    if (idx > 0) navigate(-1)
    else navigate(backTo, { replace: true })
  }

  return (
    <div className="mx-auto flex w-full max-w-150 flex-col">
      <header
        className={cx(
          'sticky top-0 z-30 pt-safe transition-colors duration-base',
          collapsed ? 'material border-b border-hairline' : 'border-b border-transparent bg-bg',
        )}
      >
        <div className="grid h-11 grid-cols-[1fr_auto_1fr] items-center px-1">
          <div className="flex justify-start">
            {variant === 'sub' && (
              <button
                type="button"
                onClick={goBack}
                className="flex h-11 items-center gap-0.5 pe-2 text-body text-accent transition-opacity duration-fast active:opacity-60"
              >
                <ChevronLeft aria-hidden size={ICON_SIZE.xl} strokeWidth={ICON_STROKE} />
                <span className="max-w-32 truncate">{backLabel}</span>
              </button>
            )}
          </div>
          {variant === 'sub' ? (
            <h1 className="truncate font-display text-headline text-ink">{title}</h1>
          ) : (
            // Visual duplicate of the large title; screen readers get the h1 below
            <span
              aria-hidden
              className={cx(
                'truncate font-display text-headline text-ink transition-opacity duration-base',
                collapsed ? 'opacity-100' : 'opacity-0',
              )}
            >
              {title}
            </span>
          )}
          <div className="flex justify-end">{actions}</div>
        </div>
      </header>
      {variant === 'tab' && (
        <div className={cx('relative overflow-x-clip px-5 pt-1 pb-3', garden && 'min-h-20 pe-28')}>
          {garden && <Garden colors={garden} />}
          <h1 ref={largeTitleRef} className="relative font-display text-large-title text-ink">
            {largeTitle ?? title}
          </h1>
          {subtitle && <p className="relative mt-0.5 text-subhead text-ink-2 first-letter:uppercase">{subtitle}</p>}
        </div>
      )}
      <div className="flex flex-col gap-8 px-4 pt-2 pb-tabbar">{children}</div>
    </div>
  )
}
