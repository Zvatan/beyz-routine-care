import 'i18next'
import type sleep from './tr.json'

declare module 'i18next' {
  interface ResourceNamespaceMap {
    sleep: typeof sleep
  }
}
