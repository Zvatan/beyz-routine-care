import { addModuleResources, i18n } from '../../../core/i18n/i18n'
import tr from './tr.json'

/** The module's i18n namespace (ARCHITECTURE §18). Imported for its side effect by every entry of the module. */
export const NS = 'caffeine'
addModuleResources(NS, tr)

/** Typed translator for non-React code (light, NLP, repository). */
export const tw = i18n.getFixedT(null, NS)
