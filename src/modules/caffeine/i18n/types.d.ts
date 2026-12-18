import 'i18next'
import type caffeine from './tr.json'

declare module 'i18next' {
  interface ResourceNamespaceMap {
    caffeine: typeof caffeine
  }
}
