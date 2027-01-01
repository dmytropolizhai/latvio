import { withoutDiacritics } from '../lookup/text.ts'
import type { LookupResult } from '../lookup/types.ts'
import { stageOf, type Review, type Stage } from '../practice/schedule.ts'
import { keyOf } from '../store/vocabulary.ts'

export type DictionaryOrder = 'newest' | 'alphabet'

export type DictionaryView = {
  search: string
  stage: Stage | 'all'
  order: DictionaryOrder
}

/** Whether a word alone leaves open which language it is translated into. */
export function hasSeveralLanguages(dictionary: LookupResult[]): boolean {
  return dictionary.some((entry) => entry.language !== dictionary[0].language)
}

const latvian = new Intl.Collator('lv')

/** The words to list. "gramata" finds "grāmata", and a translation finds its word. */
export function viewDictionary(
  dictionary: LookupResult[],
  reviews: Record<string, Review>,
  { search, stage, order }: DictionaryView,
): LookupResult[] {
  const wanted = withoutDiacritics(search.trim())
  const entries = dictionary.filter(
    (entry) =>
      (stage === 'all' || stageOf(reviews[keyOf(entry)]) === stage) &&
      (wanted === '' ||
        withoutDiacritics(entry.word).includes(wanted) ||
        withoutDiacritics(entry.translation).includes(wanted)),
  )
  return order === 'alphabet'
    ? entries.sort((a, b) => latvian.compare(a.word, b.word))
    : entries
}
