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

export type Sense = {
  gloss: string
  /** Usage note such as "sarunvaloda" (colloquial), if the sense has one. */
  label: string | null
}

/** What a word means, in Latvian. */
export type Description = {
  /** The dictionary entry, which differs from the looked-up word for inflected forms. */
  headword: string
  senses: Sense[]
}

export type DescriptionOutcome =
  | { status: 'found'; description: Description }
  | { status: 'none' }
  | { status: 'failed' }

/** A finished lookup; this is what the history stores. */
export type LookupResult = {
  word: string
  language: TargetLanguageCode
  translation: string
  description: DescriptionOutcome
  example: ExampleOutcome
}

/** A lookup as shown on screen: the description and example can still be on their way. */
export type LookupProgress = Omit<LookupResult, 'description' | 'example'> & {
  description: DescriptionOutcome | { status: 'loading' }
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
