import type { TargetLanguage } from '../domain/languages.ts'
import { translate } from './mymemory.ts'
import { findSentence } from './tatoeba.ts'
import type { Example, ExampleOutcome, LookupProgress, LookupResult } from './types.ts'
import { findUsage } from './wiktionary.ts'

type Attempt<T> = { value: T | null; failed: boolean }

/** Lets one source fail without taking the others down with it. */
function attempt<T>(request: Promise<T | null>): Promise<Attempt<T>> {
  return request.then(
    (value) => ({ value, failed: false }),
    () => ({ value: null, failed: true }),
  )
}

function found(example: Example): ExampleOutcome {
  return { status: 'found', example }
}

/**
 * Asks both sources at once, then takes the best answer available:
 * 1. a Tatoeba sentence that people already translated into the target language,
 * 2. any Tatoeba sentence, machine-translated,
 * 3. a Wiktionary usage example, machine-translated (or as is for English).
 */
async function findExample(
  word: string,
  language: TargetLanguage,
  signal: AbortSignal,
): Promise<ExampleOutcome> {
  const tatoebaSentence = attempt(findSentence(word, language, signal))
  const wiktionaryUsage = attempt(findUsage(word, signal))

  try {
    const sentence = await tatoebaSentence
    if (sentence.value) {
      const { text, translation } = sentence.value
      return found({
        text,
        translation: translation ?? (await translate(text, language.code, signal)),
        highlight: word,
        source: 'tatoeba',
        machineTranslated: translation === null,
      })
    }

    const usage = await wiktionaryUsage
    if (usage.value) {
      const english = language.code === 'en' ? usage.value.english : null
      return found({
        text: usage.value.text,
        translation: english ?? (await translate(usage.value.text, language.code, signal)),
        highlight: usage.value.highlight,
        source: 'wiktionary',
        machineTranslated: english === null,
      })
    }

    return sentence.failed || usage.failed ? { status: 'failed' } : { status: 'none' }
  } catch {
    return { status: 'failed' }
  }
}

/**
 * Translates a Latvian word and finds an example sentence for it.
 *
 * The translation usually arrives well before the example, so it is reported
 * through `onTranslated` as soon as it is known. A missing or failed example
 * never fails the lookup: the translation is what the user asked for first.
 */
export async function lookupWord(
  word: string,
  language: TargetLanguage,
  signal: AbortSignal,
  onTranslated?: (progress: LookupProgress) => void,
): Promise<LookupResult> {
  const example = findExample(word, language, signal)
  const translation = await translate(word, language.code, signal)
  const lookup = { word, language: language.code, translation }

  signal.throwIfAborted()
  onTranslated?.({ ...lookup, example: { status: 'loading' } })

  const result: LookupResult = { ...lookup, example: await example }
  signal.throwIfAborted()
  return result
}
