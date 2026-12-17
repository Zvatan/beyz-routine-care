import i18next from 'i18next'
import { initReactI18next } from 'react-i18next'
import core from './locales/tr/core.json'

export const LOCALE = 'tr-TR'

/**
 * Single i18next instance. Core strings are bundled; modules add their namespace with
 * `addModuleResources` when their light chunk loads (ARCHITECTURE §18).
 */
export const i18n = i18next.createInstance()

void i18n.use(initReactI18next).init({
  lng: 'tr',
  fallbackLng: 'tr',
  supportedLngs: ['tr'],
  ns: ['core'],
  defaultNS: 'core',
  resources: { tr: { core } },
  interpolation: { escapeValue: false }, // React escapes
  initAsync: false,
  returnNull: false,
})

export function addModuleResources(namespace: string, resources: Record<string, unknown>) {
  i18n.addResourceBundle('tr', namespace, resources, true, false)
}
