import type { TargetLanguage } from '../domain/languages.ts'
import { translate } from './mymemory.ts'
import { findSentence } from './tatoeba.ts'
import { findDescription } from './tezaurs.ts'
import {
  isDescriptionComplete,
  mergeDescriptions,
  type DescriptionOutcome,
  type Example,
  type ExampleOutcome,
  type LookupProgress,
  type LookupResult,
} from './types.ts'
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

/** `saved` is what was known before; it is kept when nothing better can be had. */
async function describe(
  word: string,
  signal: AbortSignal,
  saved: DescriptionOutcome,
): Promise<DescriptionOutcome> {
  const { value } = await attempt(findDescription(word, signal))
  if (!value) return saved
  if (!value.description) {
    // There was a description before, so it is the page that can't be read.
    if (saved.status === 'found') return saved
    return { status: 'none', suggestions: value.suggestions }
  }
  return mergeDescriptions(saved, { status: 'found', description: value.description })
}

/**
 * Translates a Latvian word, describes it in Latvian and finds an example
 * sentence for it.
 *
 * Each part is reported through `onProgress` as soon as it is known. Only the
 * translation can fail the lookup: it is what the user asked for first.
 * Parts already present in `saved` are reused instead of fetched again, and a
 * partial description is shown until the full one arrives.
 */
export async function lookupWord(
  word: string,
  language: TargetLanguage,
  signal: AbortSignal,
  onProgress?: (progress: LookupProgress) => void,
  saved?: LookupResult,
): Promise<LookupResult> {
  const savedDescription = saved?.description ?? { status: 'failed' }
  const savedExample = saved?.example ?? { status: 'failed' }
  const pendingDescription = isDescriptionComplete(savedDescription)
    ? savedDescription
    : describe(word, signal, savedDescription)
  const pendingExample =
    savedExample.status === 'failed' ? findExample(word, language, signal) : savedExample
  const translation = saved?.translation ?? (await translate(word, language.code, signal))

  let progress: LookupProgress = {
    word,
    language: language.code,
    translation,
    description: savedDescription.status === 'failed' ? { status: 'loading' } : savedDescription,
    example: savedExample.status === 'failed' ? { status: 'loading' } : savedExample,
  }
  function report(part: Partial<LookupProgress>): void {
    if (signal.aborted) return
    progress = { ...progress, ...part }
    onProgress?.(progress)
  }
  report({})

  const [description, example] = await Promise.all([
    Promise.resolve(pendingDescription).then((description) => {
      report({ description })
      return description
    }),
    Promise.resolve(pendingExample).then((example) => {
      report({ example })
      return example
    }),
  ])

  signal.throwIfAborted()
  return { word, language: language.code, translation, description, example }
}
