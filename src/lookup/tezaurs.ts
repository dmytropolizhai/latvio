import { Capacitor } from '@capacitor/core'
import { getPage } from './http.ts'
import { htmlToText } from './text.ts'
import { TEZAURS_DEV_PATH, TEZAURS_SITE } from './tezaursSite.ts'
import type { Description, Sense } from './types.ts'

const MAX_SENSES = 3

// Top-level senses only: their ids are s1, s2, …, while sub-senses are s1.1.
// An entry with a single sense leaves out the sense number.
const SENSE =
  /<div class="dict_Sense" id="s\d+">(?:<span class="dict_SenseNumber">[^<]*<\/span>)?(?:<span class="dict_Verbalization">((?:(?!dict_Gloss).)*?)<\/span>\s*)?<span class="dict_Gloss">(.*?)<\/span>/gs
const HEADWORD = /data-test-id="entryNameTitle">(.*?)<\/span>/s
/** Offered on the page of an inflected form, which has no entry of its own. */
const BASE_FORM = /forma šķirklī <\/span><a href="\/([^"/]+)"/

export type TezaursPage = {
  description: Description | null
  baseForm: string | null
}

/** Homonym and sense numbers are set as <sup>/<sub> and are noise here. */
function toText(html: string): string {
  return htmlToText(html.replace(/<(su[bp])>.*?<\/\1>/gs, ''))
}

/**
 * Tēzaurs' API needs a key, so this reads the public entry page instead.
 * If their markup changes, lookups report no description.
 */
export function parseEntry(html: string): TezaursPage {
  const headword = toText(HEADWORD.exec(html)?.[1] ?? '')
  const senses = Array.from(html.matchAll(SENSE), ([, label, gloss]): Sense => ({
    gloss: toText(gloss),
    label: toText(label ?? '') || null,
  }))
    .filter((sense) => sense.gloss)
    .slice(0, MAX_SENSES)

  return {
    description: headword && senses.length > 0 ? { headword, senses } : null,
    baseForm: BASE_FORM.exec(html)?.[1] ?? null,
  }
}

async function fetchEntry(path: string, signal: AbortSignal): Promise<TezaursPage | null> {
  const base = Capacitor.isNativePlatform()
    ? TEZAURS_SITE
    : new URL(TEZAURS_DEV_PATH, location.origin).href
  // Concatenated: resolved as a relative URL, "roka:1" would read as a "roka:" scheme.
  const html = await getPage(new URL(base + path), signal)
  return html === null ? null : parseEntry(html)
}

/** The Latvian meanings of a word, or of its base word if it is an inflected form. */
export async function findDescription(
  word: string,
  signal: AbortSignal,
): Promise<Description | null> {
  const page = await fetchEntry(encodeURIComponent(word), signal)
  if (page?.description) return page.description
  if (!page?.baseForm) return null
  return (await fetchEntry(page.baseForm, signal))?.description ?? null
}
