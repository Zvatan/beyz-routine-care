import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { toast, useToastStore } from '../design/components/toast'

/**
 * ADR-08: a new version never reloads the page on its own. When it is ready the user sees
 * "Yeni sürüm hazır." with "Yenile" and chooses the moment.
 */
export function UpdatePrompt() {
  const { t } = useTranslation()
  const {
    needRefresh: [needRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW()

  useEffect(() => {
    if (!needRefresh) return
    const id = toast(t('update.ready'), {
      duration: null,
      action: { label: t('update.reload'), onPress: () => void updateServiceWorker(true) },
    })
    return () => useToastStore.getState().dismiss(id)
  }, [needRefresh, t, updateServiceWorker])

  useEffect(() => {
    if (!offlineReady) return
    toast(t('update.offlineReady'))
    setOfflineReady(false)
  }, [offlineReady, setOfflineReady, t])

  return null
}
