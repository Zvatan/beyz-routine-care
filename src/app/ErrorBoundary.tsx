import { TriangleExclamationPoint } from 'lucide-react'
import { Component, useEffect, type ErrorInfo, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { isRouteErrorResponse, useRouteError } from 'react-router'
import { Button } from '../design/components/Button'
import { EmptyState } from '../design/components/EmptyState'
import { reportError } from './errorReporting'

/** DESIGN_SYSTEM §10: what happened + how to fix it; no apology, no vagueness. */
function ErrorMessage({ notFound = false }: { notFound?: boolean }) {
  const { t } = useTranslation()
  return (
    <div className="mx-auto max-w-150 pt-safe">
      <EmptyState
        icon={TriangleExclamationPoint}
        family="sand"
        title={notFound ? undefined : t('errors.boundaryTitle')}
        body={notFound ? t('errors.notFound') : t('errors.boundaryBody')}
        action={
          <Button variant="secondary" onClick={() => window.location.reload()}>
            {t('errors.restart')}
          </Button>
        }
      />
    </div>
  )
}

/** Shown while the first lazy route of a cold start loads (usually a few ms from the SW cache). */
export function BootFallback() {
  return null
}

/** Route-level `errorElement`: one failing screen does not take the app down. */
export function RouteError() {
  const error = useRouteError()
  const notFound = isRouteErrorResponse(error) && error.status === 404
  useEffect(() => {
    if (!notFound) reportError(error, 'route')
  }, [error, notFound])
  return <ErrorMessage notFound={notFound} />
}

/** For module areas rendered inside a screen (each module gets its own boundary — ARCHITECTURE §20). */
export class ErrorBoundary extends Component<{ children: ReactNode; context?: string; fallback?: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    reportError(error, `${this.props.context ?? 'boundary'}${info.componentStack ? `\n${info.componentStack.slice(0, 1000)}` : ''}`)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return this.props.fallback ?? <ErrorMessage />
  }
}
