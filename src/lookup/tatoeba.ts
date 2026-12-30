import type { TargetLanguage } from '../domain/languages.ts'
import { getJson } from './http.ts'
import { findWord, wordCount } from './text.ts'

const ENDPOINT = 'https://api.tatoeba.org/v1/sentences'
const LATVIAN = 'lvs'
const MIN_SENTENCE_WORDS = 3

type TatoebaTranslation = { text?: string; is_direct?: boolean }

export type TatoebaSentence = {
  text: string
  translations?: (TatoebaTranslation | TatoebaTranslation[])[]
}

type TatoebaResponse = { data?: TatoebaSentence[] }

export type TatoebaExample = { text: string; translation: string | null }

/** A direct translation beats one reached through a third language. */
function pickTranslation(sentence: TatoebaSentence): string | null {
  const translations = (sentence.translations ?? []).flat()
  const translation =
    translations.find((candidate) => candidate.is_direct && candidate.text) ??
    translations.find((candidate) => candidate.text)
  return translation?.text ?? null
}

/**
 * Sentences arrive shortest first. A translated one beats an untranslated one,
 * and within each group the shortest that is still a real sentence wins.
 */
export function pickSentence(sentences: TatoebaSentence[], word: string): TatoebaExample | null {
  const examples = sentences
    .filter((sentence) => findWord(sentence.text, word))
    .map((sentence): TatoebaExample => ({
      text: sentence.text,
      translation: pickTranslation(sentence),
    }))

  const isLongEnough = (example: TatoebaExample) =>
    wordCount(example.text) >= MIN_SENTENCE_WORDS
  const translated = examples.filter((example) => example.translation !== null)

  return (
    translated.find(isLongEnough) ??
    translated[0] ??
    examples.find(isLongEnough) ??
    examples[0] ??
    null
  )
}

/**
 * A Latvian sentence containing `word`, with its translation into `language`
 * when Tatoeba has one.
 *
 * Tatoeba delays clients to roughly one request every three seconds, so this
 * asks for everything in a single call.
 */
export async function findSentence(
  word: string,
  language: TargetLanguage,
  signal: AbortSignal,
): Promise<TatoebaExample | null> {
  const url = new URL(ENDPOINT)
  url.searchParams.set('lang', LATVIAN)
  url.searchParams.set('q', `"${word}"`)
  url.searchParams.set('sort', 'words')
  url.searchParams.set('limit', '50')
  url.searchParams.set('is_unapproved', 'no')
  url.searchParams.set('showtrans:lang', language.tatoebaCode)

  const response = await getJson<TatoebaResponse>(url, signal)
  return pickSentence(response?.data ?? [], word)
}
