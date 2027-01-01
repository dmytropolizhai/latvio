import { useMemo } from 'react'
import type { LookupResult } from '../lookup/types.ts'
import { keyOf, useVocabularyStore } from '../store/vocabulary.ts'
import type { Day } from './calendar.ts'
import { isDue, stageOf, type Review, type Stage } from './schedule.ts'
import { useToday } from './useToday.ts'

export type DeckSummary = {
  /** Words to practise today: the ones seen before, longest overdue first, then new ones. */
  due: LookupResult[]
  stages: Record<Stage, number>
  /** When words come up next, if none are due now. */
  next: { day: Day; count: number } | null
}

export function summarizeDeck(
  dictionary: LookupResult[],
  reviews: Record<string, Review>,
  today: Day,
): DeckSummary {
  const stages = { new: 0, learning: 0, known: 0 }
  const fresh: LookupResult[] = []
  const seen: { entry: LookupResult; day: Day }[] = []
  const later = new Map<Day, number>()

  for (const entry of dictionary) {
    const review = reviews[keyOf(entry)]
    stages[stageOf(review)] += 1
    if (!review) fresh.push(entry)
    else if (isDue(review, today)) seen.push({ entry, day: review.due })
    else later.set(review.due, (later.get(review.due) ?? 0) + 1)
  }

  seen.sort((a, b) => a.day.localeCompare(b.day))
  // The dictionary is newest first; words are learned in the order they were added.
  const due = [...seen.map(({ entry }) => entry), ...fresh.reverse()]
  const [nextDay] = [...later.keys()].sort()
  return {
    due,
    stages,
    next: due.length === 0 && nextDay ? { day: nextDay, count: later.get(nextDay)! } : null,
  }
}

export function useDeck(): DeckSummary & { today: Day } {
  const dictionary = useVocabularyStore((store) => store.dictionary)
  const reviews = useVocabularyStore((store) => store.reviews)
  const today = useToday()
  return useMemo(
    () => ({ ...summarizeDeck(dictionary, reviews, today), today }),
    [dictionary, reviews, today],
  )
}
