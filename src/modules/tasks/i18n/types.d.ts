import 'i18next'
import type tasks from './tr.json'

declare module 'i18next' {
  interface ResourceNamespaceMap {
    tasks: typeof tasks
  }
}
