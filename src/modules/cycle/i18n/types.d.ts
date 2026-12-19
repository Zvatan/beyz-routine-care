import 'i18next'
import type cycle from './tr.json'

declare module 'i18next' {
  interface ResourceNamespaceMap {
    cycle: typeof cycle
  }
}
