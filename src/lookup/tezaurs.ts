import { Capacitor } from '@capacitor/core'
import { getPage } from './http.ts'
import { parseConjugation } from './conjugation.ts'
import { htmlToText, isSameWord, withoutDiacritics } from './text.ts'
import { TEZAURS_DEV_PATH, TEZAURS_SITE } from './tezaursSite.ts'
import { LookupError, type Conjugation, type Description, type Sense } from './types.ts'

const MAX_SENSES = 3
const MAX_SIMILAR = 8
const MAX_SUGGESTIONS = 5
/** Each of these is one more page to fetch. */
const MAX_RELATED_PAGES = 2

// Top-level senses only: their ids are s1, s2, …, while sub-senses are s1.1.
// An entry with a single sense leaves out the sense number.
const SENSE =
  /<div class="dict_Sense" id="s\d+">(?:<span class="dict_SenseNumber">[^<]*<\/span>)?(?:<span class="dict_Verbalization">((?:(?!dict_Gloss).)*?)<\/span>\s*)?<span class="dict_Gloss">(.*?)<\/span>/gs
const HEADWORD = /data-test-id="entryNameTitle">(.*?)<\/span>/s
/** Where a sense starts, or a sub-sense. */
const SENSE_START = /(?=<div class="dict_Sense" id=")/
const TOP_LEVEL_SENSE = /^<div class="dict_Sense" id="s\d+"/
/** Entries offered next to the queried word, each with the reason it is offered. */
const NEARBY_BOX = /id="similarWords">(.*?)<a href="\/_search\//s
const NEARBY = /<span[^>]*>([^<]*)<\/span><a href="\/([^"/]+)"[^>]*>(.*?)<\/a>/gs
/** "gāju" is a form of "iet"; "viņa" and "šī" are listed under "viņš" and "šis". */
const BASE_REASONS = ['forma šķirklī', 'pamatleksēma šķirklī']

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
  /** The words the queried one is a form of. */
  bases: BaseWord[]
  /** Existing words spelled like the queried one. */
  suggestions: BaseWord[]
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

/** Synonyms of the senses that are shown; those of the others could mean the opposite. */
function parseSimilar(page: string, headword: string): string[] {
  const html = page
    .split(SENSE_START)
    .filter((part) => TOP_LEVEL_SENSE.test(part))
    .slice(0, MAX_SENSES)
    .join('')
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
  const isForm = (reason: string) => BASE_REASONS.includes(reason)

  return {
    entry:
      headword && senses.length > 0
        ? { headword, senses, similar: parseSimilar(html, headword) }
        : null,
    conjugation: parseConjugation(html),
    bases: nearby
      .filter(({ reason }) => isForm(reason))
      .map(({ word, path }) => ({ word, path })),
    suggestions: nearby
      .filter(({ reason }) => !isForm(reason))
      .map(({ word, path }) => ({ word, path })),
  }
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
 * The first word, then verbs before others, as only they have a conjugation:
 * "varu" is listed under "vara" (twice), "vare" and only then "varēt".
 */
function pickRelated(words: BaseWord[]): BaseWord[] {
  const [first, ...rest] = words.filter(
    ({ word }, index) => words.findIndex((other) => other.word === word) === index,
  )
  if (!first) return []
  const isVerb = ({ word }: BaseWord) => /t(ies)?$/.test(word)
  const verbsFirst = [...rest.filter(isVerb), ...rest.filter((word) => !isVerb(word))]
  return [first, ...verbsFirst].slice(0, MAX_RELATED_PAGES)
}

async function fetchRelated(words: BaseWord[], signal: AbortSignal) {
  const answers = await Promise.allSettled(
    pickRelated(words).map(({ path }) => fetchEntry(path, signal)),
  )
  signal.throwIfAborted()
  return {
    pages: answers
      .map((answer) => (answer.status === 'fulfilled' ? answer.value : null))
      .filter((page) => page !== null),
    failure: answers.find((answer) => answer.status === 'rejected'),
  }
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

  // Words arrive in lower case, but names have their entry under "Rīga". A base
  // word is the better guess: "bija" is from "būt", and seldom the river Bija.
  const capitalized = own.suggestions.filter((suggestion) => isSameWord(suggestion.word, word))
  const isOwnComplete = own.entry !== null && own.conjugation !== null
  let { pages, failure } = await fetchRelated(isOwnComplete ? [] : own.bases, signal)
  pages = [own, ...pages]
  if (!failure && !pages.some((page) => page.entry)) {
    ;({ pages, failure } = await fetchRelated(capitalized, signal))
  }

  const entry = pages.find((page) => page.entry)?.entry
  if (!entry) {
    if (failure) throw failure.reason
    const similarlySpelled = own.suggestions.map((suggestion) => suggestion.word)
    return {
      description: null,
      suggestions: rankSuggestions(
        unique(similarlySpelled).filter((other) => !isSameWord(other, word)),
        word,
      ),
    }
  }
  return {
    description: {
      ...entry,
      otherBases: unique(own.bases.map((base) => base.word)).filter(
        (base) => base !== entry.headword && base !== word,
      ),
      conjugation: pages.find((page) => page.conjugation)?.conjugation ?? null,
      // The missing page may have had the better answer, so it is asked again next time.
      ...(failure && { isPartial: true }),
    },
    suggestions: [],
  }
}
