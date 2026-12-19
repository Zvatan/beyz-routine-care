import 'i18next'
import type routines from './tr.json'

declare module 'i18next' {
  interface ResourceNamespaceMap {
    routines: typeof routines
  }
}
