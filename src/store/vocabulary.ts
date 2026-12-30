import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  DEFAULT_LANGUAGE_CODE,
  isTargetLanguageCode,
  type TargetLanguageCode,
} from '../domain/languages.ts'
import { isMojibake } from '../lookup/text.ts'
import type { LookupResult } from '../lookup/types.ts'

const HISTORY_LIMIT = 50

type VocabularyState = {
  language: TargetLanguageCode
  /** Most recent first; one entry per word and language. */
  history: LookupResult[]
  setLanguage: (language: TargetLanguageCode) => void
  remember: (result: LookupResult) => void
  clearHistory: () => void
}

function isSameLookup(a: LookupResult, word: string, language: TargetLanguageCode): boolean {
  return a.word === word && a.language === language
}

export function findInHistory(
  history: LookupResult[],
  word: string,
  language: TargetLanguageCode,
): LookupResult | undefined {
  return history.find((entry) => isSameLookup(entry, word, language))
}

export const useVocabularyStore = create<VocabularyState>()(
  persist(
    (set) => ({
      language: DEFAULT_LANGUAGE_CODE,
      history: [],
      setLanguage: (language) => set({ language }),
      remember: (result) =>
        set((state) => ({
          history: [
            result,
            ...state.history.filter(
              (entry) => !isSameLookup(entry, result.word, result.language),
            ),
          ].slice(0, HISTORY_LIMIT),
        })),
      clearHistory: () => set({ history: [] }),
    }),
    {
      name: 'latvio',
      version: 1,
      partialize: ({ language, history }) => ({ language, history }),
      merge: (persisted, current) => {
        const saved = (persisted ?? {}) as Partial<VocabularyState>
        return {
          ...current,
          language: isTargetLanguageCode(saved.language) ? saved.language : current.language,
          history: Array.isArray(saved.history)
            ? // Words saved before descriptions existed get theirs on the next lookup.
              // Garbled translations are dropped so that they get fetched again.
              saved.history
                .filter((entry) => !isMojibake(entry.translation))
                .map((entry) => ({
                  ...entry,
                  description: entry.description ?? { status: 'failed' },
                }))
            : current.history,
        }
      },
    },
  ),
)
