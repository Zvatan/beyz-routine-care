import 'i18next'
import type water from './tr.json'

declare module 'i18next' {
  interface ResourceNamespaceMap {
    water: typeof water
  }
}
