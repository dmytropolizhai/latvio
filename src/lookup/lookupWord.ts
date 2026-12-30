import type { TargetLanguage } from '../domain/languages.ts'
import { translate } from './mymemory.ts'
import { findSentence } from './tatoeba.ts'
import { findDescription } from './tezaurs.ts'
import type {
  DescriptionOutcome,
  Example,
  ExampleOutcome,
  LookupProgress,
  LookupResult,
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

async function describe(word: string, signal: AbortSignal): Promise<DescriptionOutcome> {
  const { value } = await attempt(findDescription(word, signal))
  if (!value) return { status: 'failed' }
  if (!value.description) return { status: 'none', suggestions: value.suggestions }
  return { status: 'found', description: value.description }
}

/**
 * Translates a Latvian word, describes it in Latvian and finds an example
 * sentence for it.
 *
 * Each part is reported through `onProgress` as soon as it is known. Only the
 * translation can fail the lookup: it is what the user asked for first.
 * Parts already present in `saved` are reused instead of fetched again.
 */
export async function lookupWord(
  word: string,
  language: TargetLanguage,
  signal: AbortSignal,
  onProgress?: (progress: LookupProgress) => void,
  saved?: LookupResult,
): Promise<LookupResult> {
  const pendingDescription =
    saved && saved.description.status !== 'failed' ? saved.description : describe(word, signal)
  const pendingExample =
    saved && saved.example.status !== 'failed' ? saved.example : findExample(word, language, signal)
  const translation = saved?.translation ?? (await translate(word, language.code, signal))

  let progress: LookupProgress = {
    word,
    language: language.code,
    translation,
    description: { status: 'loading' },
    example: { status: 'loading' },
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
