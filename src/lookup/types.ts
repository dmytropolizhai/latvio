import type { TargetLanguageCode } from '../domain/languages.ts'

export type ExampleSource = 'tatoeba' | 'wiktionary'

export type Example = {
  /** The Latvian sentence or phrase. */
  text: string
  translation: string
  /** The exact form of the word as it appears in `text`, if known. */
  highlight: string | null
  source: ExampleSource
  /** False when the translation was written by a person. */
  machineTranslated: boolean
}

export type ExampleOutcome =
  | { status: 'found'; example: Example }
  | { status: 'none' }
  | { status: 'failed' }

/** A finished lookup; this is what the history stores. */
export type LookupResult = {
  word: string
  language: TargetLanguageCode
  translation: string
  example: ExampleOutcome
}

/** A lookup as shown on screen: the example can still be on its way. */
export type LookupProgress = Omit<LookupResult, 'example'> & {
  example: ExampleOutcome | { status: 'loading' }
}

export type LookupErrorKind = 'network' | 'quota' | 'service'

export class LookupError extends Error {
  readonly kind: LookupErrorKind

  constructor(kind: LookupErrorKind, message: string) {
    super(message)
    this.name = 'LookupError'
    this.kind = kind
  }
}
