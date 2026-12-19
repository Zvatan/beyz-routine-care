import 'i18next'
import type planner from './tr.json'

declare module 'i18next' {
  interface ResourceNamespaceMap {
    planner: typeof planner
  }
}
