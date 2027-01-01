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

export type Tense = 'present' | 'past' | 'future'
/** "viņš" stands for the whole 3rd person, whose singular and plural are the same. */
export type Person = 'es' | 'tu' | 'viņš' | 'mēs' | 'jūs'
export type Mood = 'imperative' | 'conditional' | 'debitive' | 'reported'
export type ConjugationClass = '1' | '2' | '3' | 'irregular'

/** The forms of a verb. A list holds the variants of one form ("iesiet", "iesit"). */
export type Conjugation = {
  infinitive: string
  class: ConjugationClass | null
  tenses: Record<Tense, Record<Person, string[]>>
  moods: Record<Mood, string[]>
}

/** What a word means, in Latvian. */
export type Description = {
  /** The dictionary entry, which differs from the looked-up word for inflected forms. */
  headword: string
  senses: Sense[]
  /** Synonyms, closest first. */
  similar: string[]
  /** Other words the looked-up form belongs to: "roku" is from "rakt", "roka" and "roks". */
  otherBases: string[]
  /** Only for verbs and their forms. */
  conjugation: Conjugation | null
  /** True when some of this is missing and should be asked for again, if that is possible. */
  isPartial?: boolean
}

export type DescriptionOutcome =
  | { status: 'found'; description: Description }
  /** `suggestions` are existing words with a similar spelling. */
  | { status: 'none'; suggestions: string[] }
  | { status: 'failed' }

/** A finished lookup; this is what the history stores. */
export type LookupResult = {
  word: string
  language: TargetLanguageCode
  translation: string
  description: DescriptionOutcome
  example: ExampleOutcome
}

/** Whether there is nothing left to ask the word services for. */
export function isComplete({ description, example }: LookupResult): boolean {
  return isDescriptionComplete(description) && example.status !== 'failed'
}

export function isDescriptionComplete(outcome: DescriptionOutcome): boolean {
  if (outcome.status === 'found') return !outcome.description.isPartial
  return outcome.status === 'none'
}

/** How much there is to lose: nothing, a part, or everything there is to know. */
function worth(outcome: DescriptionOutcome | ExampleOutcome): number {
  if (outcome.status === 'failed') return 0
  return outcome.status === 'found' && 'description' in outcome && outcome.description.isPartial
    ? 1
    : 2
}

/** The better of two answers. Two partial ones may each lack what the other has. */
export function mergeDescriptions(
  saved: DescriptionOutcome,
  next: DescriptionOutcome,
): DescriptionOutcome {
  if (saved.status !== 'found') return worth(saved) > worth(next) ? saved : next
  // There was a description before, so it is the page that couldn't be read.
  if (next.status !== 'found' || worth(saved) > worth(next)) return saved
  if (!next.description.isPartial) return next
  const conjugation = next.description.conjugation ?? saved.description.conjugation
  return { ...next, description: { ...next.description, conjugation } }
}

/** `next`, except for the parts that `saved` knows better: a failure never replaces an answer. */
export function mergeLookups(saved: LookupResult | undefined, next: LookupResult): LookupResult {
  if (!saved) return next
  return {
    ...next,
    description: mergeDescriptions(saved.description, next.description),
    example: worth(saved.example) > worth(next.example) ? saved.example : next.example,
  }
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
