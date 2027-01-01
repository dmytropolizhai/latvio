import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import {
  DEFAULT_LANGUAGE_CODE,
  isTargetLanguageCode,
  type TargetLanguageCode,
} from '../domain/languages.ts'
import { repairMojibake } from '../lookup/text.ts'
import {
  mergeLookups,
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
  /** The day each lesson was first finished, by its id. */
  lessons: Record<string, Day>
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
  /**
   * Marks a lesson as finished, keeps its `words` as flashcards and counts its
   * answers as practice. Words already in the dictionary stay as they are.
   */
  finishLesson: (id: string, words: LookupResult[], answerCount: number, today: Day) => void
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
 * Grows when descriptions become more complete or more correct. Older ones stay
 * readable without a connection and are asked for again when the word is opened.
 */
const DESCRIPTION_FORMAT = 2

function restoreDescription(
  saved: DescriptionOutcome | undefined,
  isCurrent: boolean,
): DescriptionOutcome {
  if (saved?.status === 'found' && Array.isArray(saved.description?.senses)) {
    if (isCurrent) return saved
    const { headword, senses } = saved.description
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
  if (isCurrent && saved?.status === 'none' && Array.isArray(saved.suggestions)) return saved
  return { status: 'failed' }
}

/** Earlier versions could save garbled translations. */
function restore(saved: unknown, isCurrent: boolean): LookupResult[] {
  if (!Array.isArray(saved)) return []
  return (saved as LookupResult[])
    .filter(
      (entry) =>
        typeof entry?.word === 'string' &&
        typeof entry.translation === 'string' &&
        isTargetLanguageCode(entry.language),
    )
    .map((entry) => ({
      ...entry,
      translation: repairMojibake(entry.translation),
      description: restoreDescription(entry.description, isCurrent),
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

function restoreLessons(saved: unknown): Record<string, Day> {
  return restoreRecord<Day>(saved, (day) => isDay(day))
}

/** `activity` with `count` more answers today, and without the days too old to matter. */
function countAnswers(activity: Record<Day, number>, today: Day, count: number): Record<Day, number> {
  const oldest = addDays(today, -ACTIVITY_DAYS)
  const recent = Object.entries(activity).filter(([day]) => day > oldest)
  return { ...Object.fromEntries(recent), [today]: (activity[today] ?? 0) + count }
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
      lessons: {},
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
        set(({ reviews, activity }) => ({
          reviews: answer ? { ...reviews, [key]: grade(reviews[key], answer, today) } : reviews,
          activity: countAnswers(activity, today, 1),
        })),
      setDirection: (direction) => set({ direction }),
      finishLesson: (id, words, answerCount, today) =>
        set((state) => {
          const added = words
            .filter((word) => !findSaved(state.dictionary, word.word, word.language))
            // The lesson's translation, with what a lookup of the word has found.
            .map((word) => mergeLookups(findSaved(state.history, word.word, word.language), word))
          return {
            // The first day stays: a lesson can be taken again.
            lessons: { [id]: today, ...state.lessons },
            // Newest first, and practice asks for the oldest first: the order of the lesson.
            dictionary: [...added.reverse(), ...state.dictionary],
            activity: countAnswers(state.activity, today, answerCount),
          }
        }),
    }),
    {
      name: 'latvio',
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: ({ language, history, dictionary, reviews, activity, direction, lessons }) => ({
        language,
        history,
        dictionary,
        reviews,
        activity,
        direction,
        lessons,
        descriptionFormat: DESCRIPTION_FORMAT,
      }),
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<VocabularyState> & { descriptionFormat?: number }
        const isCurrent = saved.descriptionFormat === DESCRIPTION_FORMAT
        return {
          ...current,
          language: isTargetLanguageCode(saved.language) ? saved.language : current.language,
          history: restore(saved.history, isCurrent),
          dictionary: restore(saved.dictionary, isCurrent),
          reviews: restoreReviews(saved.reviews),
          activity: restoreActivity(saved.activity),
          direction: isDirection(saved.direction) ? saved.direction : current.direction,
          lessons: restoreLessons(saved.lessons),
        }
      },
    },
  ),
)
