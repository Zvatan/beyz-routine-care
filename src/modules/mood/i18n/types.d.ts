import 'i18next'
import type mood from './tr.json'

declare module 'i18next' {
  interface ResourceNamespaceMap {
    mood: typeof mood
  }
}
