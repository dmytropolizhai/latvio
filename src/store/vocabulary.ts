import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  DEFAULT_LANGUAGE_CODE,
  isTargetLanguageCode,
  type TargetLanguageCode,
} from '../domain/languages.ts'
import { isMojibake } from '../lookup/text.ts'
import type { DescriptionOutcome, LookupProgress, LookupResult } from '../lookup/types.ts'

const HISTORY_LIMIT = 50

type VocabularyState = {
  language: TargetLanguageCode
  /** Most recent first; one entry per word and language. */
  history: LookupResult[]
  /** The words the user chose to keep, newest first. */
  dictionary: LookupResult[]
  setLanguage: (language: TargetLanguageCode) => void
  remember: (result: LookupResult) => void
  clearHistory: () => void
  addToDictionary: (result: LookupProgress) => void
  removeFromDictionary: (word: string, language: TargetLanguageCode) => void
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

/** Parts still on their way are marked as failed, so that opening the word fetches them. */
function settle(progress: LookupProgress): LookupResult {
  const { description, example } = progress
  return {
    ...progress,
    description: description.status === 'loading' ? { status: 'failed' } : description,
    example: example.status === 'loading' ? { status: 'failed' } : example,
  }
}

/** False for descriptions saved by versions that didn't store everything shown today. */
function isUpToDate(description: DescriptionOutcome | undefined): boolean {
  if (description?.status === 'found') return 'conjugation' in description.description
  if (description?.status === 'none') return 'suggestions' in description
  return false
}

/**
 * Outdated descriptions are fetched again on the next lookup. Garbled
 * translations are dropped so that they get fetched again too.
 */
function restore(saved: unknown): LookupResult[] {
  if (!Array.isArray(saved)) return []
  return (saved as LookupResult[])
    .filter((entry) => !isMojibake(entry.translation))
    .map((entry) => ({
      ...entry,
      description: isUpToDate(entry.description) ? entry.description : { status: 'failed' },
    }))
}

export const useVocabularyStore = create<VocabularyState>()(
  persist(
    (set) => ({
      language: DEFAULT_LANGUAGE_CODE,
      history: [],
      dictionary: [],
      setLanguage: (language) => set({ language }),
      remember: (result) =>
        set((state) => ({
          history: [
            result,
            ...state.history.filter(
              (entry) => !isSameLookup(entry, result.word, result.language),
            ),
          ].slice(0, HISTORY_LIMIT),
          // A kept word may have been missing parts that are known now.
          dictionary: state.dictionary.map((entry) =>
            isSameLookup(entry, result.word, result.language) ? result : entry,
          ),
        })),
      clearHistory: () => set({ history: [] }),
      addToDictionary: (result) =>
        set((state) =>
          findSaved(state.dictionary, result.word, result.language)
            ? state
            : { dictionary: [settle(result), ...state.dictionary] },
        ),
      removeFromDictionary: (word, language) =>
        set((state) => ({
          dictionary: state.dictionary.filter((entry) => !isSameLookup(entry, word, language)),
        })),
    }),
    {
      name: 'latvio',
      version: 1,
      partialize: ({ language, history, dictionary }) => ({ language, history, dictionary }),
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<VocabularyState>
        return {
          ...current,
          language: isTargetLanguageCode(saved.language) ? saved.language : current.language,
          history: restore(saved.history),
          dictionary: restore(saved.dictionary),
        }
      },
    },
  ),
)
