import 'i18next'
import type habits from './tr.json'

declare module 'i18next' {
  interface ResourceNamespaceMap {
    habits: typeof habits
  }
}
