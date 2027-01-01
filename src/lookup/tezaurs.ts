import { Capacitor } from '@capacitor/core'
import { getPage } from './http.ts'
import { parseConjugation } from './conjugation.ts'
import { htmlToText } from './text.ts'
import { TEZAURS_DEV_PATH, TEZAURS_SITE } from './tezaursSite.ts'
import { LookupError, type Conjugation, type Description, type Sense } from './types.ts'

const MAX_SENSES = 3
const MAX_SIMILAR = 8
const MAX_SUGGESTIONS = 5
/** Each base word is one more page to fetch. */
const MAX_BASE_PAGES = 2

// Top-level senses only: their ids are s1, s2, …, while sub-senses are s1.1.
// An entry with a single sense leaves out the sense number.
const SENSE =
  /<div class="dict_Sense" id="s\d+">(?:<span class="dict_SenseNumber">[^<]*<\/span>)?(?:<span class="dict_Verbalization">((?:(?!dict_Gloss).)*?)<\/span>\s*)?<span class="dict_Gloss">(.*?)<\/span>/gs
const HEADWORD = /data-test-id="entryNameTitle">(.*?)<\/span>/s
/** Entries offered next to the queried word, each with the reason it is offered. */
const NEARBY_BOX = /id="similarWords">(.*?)<a href="\/_search\//s
const NEARBY = /<span[^>]*>([^<]*)<\/span><a href="\/([^"/]+)"[^>]*>(.*?)<\/a>/gs
const INFLECTED_FORM = 'forma šķirklī'

const RELATION =
  /<div class="wn-relation-heading">([^<]*)(.*?)(?=<div class="wn-relation-heading">|<\/details>|$)/gs
const RELATED_WORD = /<div class="related-sense">(.*?)<\/div>/gs
/** Exact synonyms come before approximate ones. */
const SYNONYM_RELATIONS = ['Sinonīmi', 'Aptuvenie sinonīmi']
/** Dialectal and dated words are of little use to a learner. */
const RARE = /apvidvārds|novecojis/

/** Shown with status 200 while their server is starting. */
const NOT_READY = 'Lietotne vēl nav ielādēta'

export type BaseWord = { word: string; path: string }

export type TezaursPage = {
  entry: { headword: string; senses: Sense[]; similar: string[] } | null
  conjugation: Conjugation | null
  /** The words the queried one is an inflected form of. */
  bases: BaseWord[]
  /** Existing words spelled like the queried one. */
  suggestions: string[]
}

export type DescriptionSearch = { description: Description | null; suggestions: string[] }

/** Homonym and sense numbers are set as <sup>/<sub> and are noise here. */
function toText(html: string): string {
  return htmlToText(html.replace(/<(su[bp])>.*?<\/\1>/gs, ''))
}

function unique(words: string[]): string[] {
  return [...new Set(words)]
}

function parseSenses(html: string): Sense[] {
  return Array.from(html.matchAll(SENSE), ([, label, gloss]): Sense => ({
    gloss: toText(gloss),
    label: toText(label ?? '') || null,
  }))
    .filter((sense) => sense.gloss)
    .slice(0, MAX_SENSES)
}

function parseSimilar(html: string, headword: string): string[] {
  const relations = Array.from(html.matchAll(RELATION), ([, name, content]) => ({
    name: name.trim(),
    words: Array.from(content.matchAll(RELATED_WORD), ([, item]) => item)
      .filter((item) => !RARE.test(toText(/dict_Verbalization">(.*?)<\/span>/s.exec(item)?.[1] ?? '')))
      .map((item) => toText(/<a [^>]*>(.*?)<\/a>/s.exec(item)?.[1] ?? '')),
  }))
  const words = SYNONYM_RELATIONS.flatMap((name) =>
    relations.filter((relation) => relation.name === name).flatMap((relation) => relation.words),
  )
  return unique(words)
    .filter((word) => word && word !== headword)
    .slice(0, MAX_SIMILAR)
}

/**
 * Tēzaurs' API needs a key, so this reads the public entry page instead.
 * If their markup changes, lookups report no description.
 */
export function parsePage(html: string): TezaursPage {
  const headword = toText(HEADWORD.exec(html)?.[1] ?? '')
  const senses = parseSenses(html)
  const nearby = Array.from(
    (NEARBY_BOX.exec(html)?.[1] ?? '').matchAll(NEARBY),
    ([, reason, path, word]) => ({ reason: reason.trim(), path, word: toText(word) }),
  )
  const isForm = (reason: string) => reason === INFLECTED_FORM

  return {
    entry:
      headword && senses.length > 0
        ? { headword, senses, similar: parseSimilar(html, headword) }
        : null,
    conjugation: parseConjugation(html),
    bases: nearby
      .filter(({ reason }) => isForm(reason))
      .map(({ word, path }) => ({ word, path })),
    suggestions: unique(
      nearby.filter(({ reason }) => !isForm(reason)).map(({ word }) => word),
    ),
  }
}

function withoutDiacritics(word: string): string {
  return word.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

/** Puts words that only differ in diacritics first: "gramata" most likely means "grāmata". */
export function rankSuggestions(suggestions: string[], word: string): string[] {
  const bare = withoutDiacritics(word)
  const isSameLetters = (candidate: string) => withoutDiacritics(candidate) === bare
  return [
    ...suggestions.filter(isSameLetters),
    ...suggestions.filter((candidate) => !isSameLetters(candidate)),
  ].slice(0, MAX_SUGGESTIONS)
}

async function fetchEntry(path: string, signal: AbortSignal): Promise<TezaursPage | null> {
  const base = Capacitor.isNativePlatform()
    ? TEZAURS_SITE
    : new URL(TEZAURS_DEV_PATH, location.origin).href
  // Concatenated: resolved as a relative URL, "roka:1" would read as a "roka:" scheme.
  const html = await getPage(new URL(base + path), signal)
  if (html?.includes(NOT_READY)) throw new LookupError('service', 'Tēzaurs is starting up')
  return html === null ? null : parsePage(html)
}

/**
 * The Latvian meanings of a word, or of its base word if it is an inflected
 * form. "gāju" is both a noun of its own and a form of "iet", so the base words
 * are also asked for a conjugation the word's own entry doesn't have.
 */
export async function findDescription(
  word: string,
  signal: AbortSignal,
): Promise<DescriptionSearch> {
  const own = await fetchEntry(encodeURIComponent(word), signal)
  if (!own) return { description: null, suggestions: [] }

  const isComplete = own.entry !== null && own.conjugation !== null
  const basePages = isComplete
    ? []
    : await Promise.all(
        own.bases.slice(0, MAX_BASE_PAGES).map((base) => fetchEntry(base.path, signal)),
      )
  const pages = [own, ...basePages].filter((page) => page !== null)

  const entry = pages.find((page) => page.entry)?.entry
  if (!entry) {
    return { description: null, suggestions: rankSuggestions(own.suggestions, word) }
  }
  return {
    description: {
      ...entry,
      otherBases: unique(own.bases.map((base) => base.word)).filter(
        (base) => base !== entry.headword && base !== word,
      ),
      conjugation: pages.find((page) => page.conjugation)?.conjugation ?? null,
    },
    suggestions: [],
  }
}
