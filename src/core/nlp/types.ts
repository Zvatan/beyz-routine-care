import type { ModuleId } from '../db/types'

/** Reverses a write (Hızlı Ekle "Geri al"). */
export type Undo = () => Promise<void>

/** What a write reports back: the toast text and how to undo it. */
export interface WriteResult {
  message: string
  undo?: Undo
}

/** A moment recognised in the text ("14:30", "yarın 10'da", "2 saat sonra"). */
export interface ParsedWhen {
  at: number
  /** True when the text named a clock time, false for a bare day ("yarın") */
  hasTime: boolean
  /** The words that produced it, removed from `rest` */
  text: string
}

/** Normalised input handed to every matcher (ARCHITECTURE §14). */
export interface NlpInput {
  raw: string
  /** Turkish lower case, apostrophe suffixes split ("10'da" → "10 da"), single spaces */
  norm: string
  tokens: string[]
  /** `norm` without the date/time words */
  rest: string
  when: ParsedWhen | null
  now: number
  dayStartMinutes: number
}

/** One understood meaning, shown as preview chips before anything is saved (PRD X02). */
export interface NlpIntent {
  moduleId: ModuleId
  kind: string
  /** 0–1: higher wins; below 0.5 the result is offered, never preselected */
  confidence: number
  /** Preview chips, e.g. ["Su", "500 ml", "şimdi"] */
  chips: string[]
  save: () => Promise<WriteResult>
}

/** A module's recogniser: returns an intent or null. Pure apart from the `save` closure. */
export type NlpMatcher = (input: NlpInput) => NlpIntent | null
