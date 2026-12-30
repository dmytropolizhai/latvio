import type { TargetLanguageCode } from '../domain/languages.ts'
import { getJson } from './http.ts'
import { decodeEntities, isMojibake, repairMojibake, wordCount } from './text.ts'
import { LookupError } from './types.ts'

const ENDPOINT = 'https://api.mymemory.translated.net/get'
const MACHINE_TRANSLATION_AUTHOR = 'MT!'

type MyMemoryMatch = {
  segment?: string
  translation?: string
  'created-by'?: string
}

export type MyMemoryResponse = {
  responseData?: { translatedText?: string | null }
  responseStatus?: number | string
  responseDetails?: string
  matches?: MyMemoryMatch[]
}

function sameText(a: string, b: string): boolean {
  return a.trim().toLocaleLowerCase('lv') === b.trim().toLocaleLowerCase('lv')
}

/** Translation memories of single words often carry stray punctuation ("- Book."). */
function tidy(translation: string, source: string): string {
  // Repaired before trimming, which would cut off bytes of the last letter.
  const text = decodeEntities(repairMojibake(translation)).trim()
  if (wordCount(source) > 1) return text
  return text.replace(/^[-–—\s"'«„“]+/u, '').replace(/[\s.,;:!"'»“”]+$/u, '')
}

/**
 * MyMemory mixes machine translation with crowd-sourced translation memories.
 * The machine result is the most consistent one; memories that match the query
 * exactly come second, and the service's own pick is the last resort.
 * Some memories are stored double-encoded; those lose to any intact candidate.
 */
export function pickTranslation(response: MyMemoryResponse, source: string): string | null {
  const matches = response.matches ?? []
  const candidates = [
    matches.find((match) => match['created-by'] === MACHINE_TRANSLATION_AUTHOR)?.translation,
    ...matches
      .filter((match) => match.segment && sameText(match.segment, source))
      .map((match) => match.translation),
    response.responseData?.translatedText,
  ].filter((candidate) => candidate !== undefined && candidate !== null)

  const intactFirst = [
    ...candidates.filter((candidate) => !isMojibake(candidate)),
    ...candidates.filter(isMojibake),
  ]
  for (const candidate of intactFirst) {
    const translation = tidy(candidate, source)
    if (translation) return translation
  }
  return null
}

function assertUsable(response: MyMemoryResponse): void {
  const status = Number(response.responseStatus ?? 200)
  const details = response.responseDetails ?? ''
  const text = response.responseData?.translatedText ?? ''

  if (status === 429 || /MYMEMORY WARNING/i.test(`${details} ${text}`)) {
    throw new LookupError('quota', 'MyMemory daily limit reached')
  }
  if (status !== 200) {
    throw new LookupError('service', `MyMemory answered ${status}: ${details}`)
  }
}

export async function translate(
  text: string,
  language: TargetLanguageCode,
  signal: AbortSignal,
): Promise<string> {
  const url = new URL(ENDPOINT)
  url.searchParams.set('q', text)
  url.searchParams.set('langpair', `lv|${language}`)

  const response = await getJson<MyMemoryResponse>(url, signal)
  if (!response) throw new LookupError('service', 'MyMemory is unavailable')
  assertUsable(response)

  const translation = pickTranslation(response, text)
  if (!translation) throw new LookupError('service', 'MyMemory returned no translation')
  return translation
}
