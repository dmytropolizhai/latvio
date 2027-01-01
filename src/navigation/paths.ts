import type { TargetLanguageCode } from '../domain/languages.ts'
import { normalizeWord } from '../lookup/text.ts'

export type TabName = 'home' | 'lookup' | 'dictionary' | 'practice'

const TAB_NAMES: readonly TabName[] = ['home', 'lookup', 'dictionary', 'practice']

export function tabPath(tab: TabName): string {
  return `/${tab}`
}

/** A word's page inside a tab, so that going back returns to where it was tapped. */
export function wordPath(tab: TabName, language: TargetLanguageCode, word: string): string {
  return `/${tab}/word/${language}/${encodeURIComponent(word)}`
}

/** A lesson's page. Lessons are part of Home. */
export function lessonPath(id: string): string {
  return `${tabPath('home')}/lesson/${id}`
}

/** The tab whose first page `pathname` is, or null for pages further in. */
export function rootTab(pathname: string): TabName | null {
  return TAB_NAMES.find((tab) => tabPath(tab) === pathname) ?? null
}

/** The word in a `wordPath`. Ionic's router hands the parameter over still encoded. */
export function wordFromParam(param: string | undefined): string {
  try {
    return normalizeWord(decodeURIComponent(param ?? ''))
  } catch {
    return ''
  }
}
