import 'i18next'
import type core from './locales/tr/core.json'

declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: 'core'
    returnNull: false
  }
  interface ResourceNamespaceMap {
    core: typeof core
  }
}
