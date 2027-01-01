import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import {
  DEFAULT_LANGUAGE_CODE,
  isTargetLanguageCode,
  type TargetLanguageCode,
} from '../domain/languages.ts'
import { isMojibake, isSameWord } from '../lookup/text.ts'
import {
  mergeLookups,
  type Description,
  type DescriptionOutcome,
  type LookupProgress,
  type LookupResult,
} from '../lookup/types.ts'
import { addDays, isDay, type Day } from '../practice/calendar.ts'
import { grade, type Grade, type Review } from '../practice/schedule.ts'
import { safeStorage } from './safeStorage.ts'

const HISTORY_LIMIT = 50
/** A streak can't grow past this, which is fine: the counts are kept to draw a week. */
const ACTIVITY_DAYS = 1000

/** Which side of a card is shown first. */
export type PracticeDirection = 'latvian' | 'translation' | 'mixed'

type VocabularyState = {
  language: TargetLanguageCode
  /** Most recent first; one entry per word and language. */
  history: LookupResult[]
  /** The words the user chose to keep, newest first. */
  dictionary: LookupResult[]
  /**
   * How well each word is remembered, by `keyOf`. Stays when a word is removed
   * from the dictionary, so that putting it back continues where it was.
   */
  reviews: Record<string, Review>
  /** How many cards were answered on each day. */
  activity: Record<Day, number>
  direction: PracticeDirection
  setLanguage: (language: TargetLanguageCode) => void
  /** Puts a translated word on top of the recent ones. */
  remember: (result: LookupProgress) => void
  /** Fills in what has arrived since `remember`, wherever the word is still kept. */
  complete: (progress: LookupProgress) => void
  /** Returns what it removed, for `restoreHistory`. */
  clearHistory: () => LookupResult[]
  /** Puts back cleared words, below the ones looked up since. */
  restoreHistory: (entries: LookupResult[]) => void
  addToDictionary: (result: LookupProgress) => void
  removeFromDictionary: (word: string, language: TargetLanguageCode) => void
  /** Puts a removed word back in its old place. */
  restoreToDictionary: (entry: LookupResult, index: number) => void
  /** With `null` the answer counts as practice but doesn't change when the word is due. */
  recordAnswer: (key: string, answer: Grade | null, today: Day) => void
  setDirection: (direction: PracticeDirection) => void
}

type SavedWord = Pick<LookupResult, 'word' | 'language'>

/** Identifies a word in one language, in `reviews` and in lists on screen. */
export function keyOf({ word, language }: SavedWord): string {
  return `${language}:${word}`
}

function isSameLookup(a: LookupResult, word: string, language: TargetLanguageCode): boolean {
  return a.word === word && a.language === language
}

export function findSaved(
  entries: LookupResult[],
  word: string,
  language: TargetLanguageCode,
): LookupResult | undefined {
  return entries.find((entry) => isSameLookup(entry, word, language))
}

function replaceSaved(entries: LookupResult[], result: LookupResult): LookupResult[] {
  return entries.map((entry) =>
    isSameLookup(entry, result.word, result.language) ? mergeLookups(entry, result) : entry,
  )
}

/** The best of what the recent words and the dictionary know about a word. */
export function findKnown(
  { history, dictionary }: Pick<VocabularyState, 'history' | 'dictionary'>,
  word: string,
  language: TargetLanguageCode,
): LookupResult | undefined {
  const recent = findSaved(history, word, language)
  const kept = findSaved(dictionary, word, language)
  return kept ? mergeLookups(recent, kept) : recent
}

/** Parts still on their way are marked as failed, so that opening the word fetches them. */
function settle(progress: LookupProgress): LookupResult {
  const { description, example } = progress
  return {
    ...progress,
    description: description.status === 'loading' ? { status: 'failed' } : description,
    example: example.status === 'loading' ? { status: 'failed' } : example,
  }
}

/**
 * Descriptions saved by earlier versions lack some of what is shown today. They
 * stay readable without a connection and are asked for again on the next lookup.
 */
function restoreDescription(
  saved: DescriptionOutcome | undefined,
  word: string,
): DescriptionOutcome {
  if (saved?.status === 'found' && Array.isArray(saved.description?.senses)) {
    // Version 1.1 kept the dashes of missing verb forms as "&mdash;".
    const hasBadForms = JSON.stringify(saved.description.conjugation ?? null).includes('&mdash;')
    if ('conjugation' in saved.description && !hasBadForms) return saved
    const { headword, senses } = saved.description as Description
    return {
      status: 'found',
      description: {
        headword,
        senses,
        similar: [],
        otherBases: [],
        conjugation: null,
        isPartial: true,
      },
    }
  }
  if (saved?.status === 'none' && Array.isArray(saved.suggestions)) {
    // Version 1.1 only suggested "Rīga" for "rīga", and "Viņa" for "viņa".
    const hasBetterAnswer = saved.suggestions.some((suggestion) => isSameWord(suggestion, word))
    if (!hasBetterAnswer) return saved
  }
  return { status: 'failed' }
}

/** Garbled translations are dropped so that they get fetched again. */
function restore(saved: unknown): LookupResult[] {
  if (!Array.isArray(saved)) return []
  return (saved as LookupResult[])
    .filter(
      (entry) =>
        typeof entry?.word === 'string' &&
        typeof entry.translation === 'string' &&
        isTargetLanguageCode(entry.language) &&
        !isMojibake(entry.translation),
    )
    .map((entry) => ({
      ...entry,
      description: restoreDescription(entry.description, entry.word),
      example: entry.example ?? { status: 'failed' },
    }))
}

function restoreRecord<T>(
  saved: unknown,
  isValid: (value: Partial<T> | undefined, key: string) => boolean,
): Record<string, T> {
  if (typeof saved !== 'object' || saved === null) return {}
  return Object.fromEntries(
    Object.entries(saved as Record<string, T>).filter(([key, value]) =>
      isValid(value ?? undefined, key),
    ),
  )
}

function restoreReviews(saved: unknown): Record<string, Review> {
  return restoreRecord<Review>(
    saved,
    (review) =>
      Number.isFinite(review?.interval) && Number.isFinite(review?.ease) && isDay(review?.due),
  )
}

function restoreActivity(saved: unknown): Record<Day, number> {
  return restoreRecord<number>(saved, (count, day) => isDay(day) && Number.isFinite(count))
}

function isDirection(value: unknown): value is PracticeDirection {
  return value === 'latvian' || value === 'translation' || value === 'mixed'
}

export const useVocabularyStore = create<VocabularyState>()(
  persist(
    (set, get) => ({
      language: DEFAULT_LANGUAGE_CODE,
      history: [],
      dictionary: [],
      reviews: {},
      activity: {},
      direction: 'latvian',
      setLanguage: (language) => set({ language }),
      remember: (progress) =>
        set((state) => {
          const result = mergeLookups(
            findKnown(state, progress.word, progress.language),
            settle(progress),
          )
          return {
            history: [
              result,
              ...state.history.filter(
                (entry) => !isSameLookup(entry, result.word, result.language),
              ),
            ].slice(0, HISTORY_LIMIT),
            dictionary: replaceSaved(state.dictionary, result),
          }
        }),
      complete: (progress) =>
        set((state) => {
          const result = settle(progress)
          return {
            history: replaceSaved(state.history, result),
            dictionary: replaceSaved(state.dictionary, result),
          }
        }),
      clearHistory: () => {
        const { history } = get()
        set({ history: [] })
        return history
      },
      restoreHistory: (entries) =>
        set(({ history, dictionary }) => ({
          history: [
            ...history,
            ...entries
              .filter((entry) => !findSaved(history, entry.word, entry.language))
              // Cleared words missed what has arrived since; the dictionary didn't.
              .map((entry) => mergeLookups(findSaved(dictionary, entry.word, entry.language), entry)),
          ].slice(0, HISTORY_LIMIT),
        })),
      addToDictionary: (result) =>
        set((state) =>
          findSaved(state.dictionary, result.word, result.language)
            ? state
            : {
                // The page may be older than what another one has fetched since.
                dictionary: [
                  mergeLookups(findKnown(state, result.word, result.language), settle(result)),
                  ...state.dictionary,
                ],
              },
        ),
      removeFromDictionary: (word, language) =>
        set((state) => ({
          dictionary: state.dictionary.filter((entry) => !isSameLookup(entry, word, language)),
        })),
      restoreToDictionary: (entry, index) =>
        set(({ history, dictionary }) => {
          if (findSaved(dictionary, entry.word, entry.language)) return {}
          // A removed word missed what has arrived since; the recent words didn't.
          const known = mergeLookups(findSaved(history, entry.word, entry.language), entry)
          return {
            dictionary: [...dictionary.slice(0, index), known, ...dictionary.slice(index)],
          }
        }),
      recordAnswer: (key, answer, today) =>
        set(({ reviews, activity }) => {
          const oldest = addDays(today, -ACTIVITY_DAYS)
          const recent = Object.entries(activity).filter(([day]) => day > oldest)
          return {
            reviews: answer
              ? { ...reviews, [key]: grade(reviews[key], answer, today) }
              : reviews,
            activity: { ...Object.fromEntries(recent), [today]: (activity[today] ?? 0) + 1 },
          }
        }),
      setDirection: (direction) => set({ direction }),
    }),
    {
      name: 'latvio',
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: ({ language, history, dictionary, reviews, activity, direction }) => ({
        language,
        history,
        dictionary,
        reviews,
        activity,
        direction,
      }),
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<VocabularyState>
        return {
          ...current,
          language: isTargetLanguageCode(saved.language) ? saved.language : current.language,
          history: restore(saved.history),
          dictionary: restore(saved.dictionary),
          reviews: restoreReviews(saved.reviews),
          activity: restoreActivity(saved.activity),
          direction: isDirection(saved.direction) ? saved.direction : current.direction,
        }
      },
    },
  ),
)
