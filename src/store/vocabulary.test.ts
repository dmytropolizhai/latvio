import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { LookupProgress, LookupResult } from '../lookup/types.ts'

const stored = new Map<string, string>()

async function openStore() {
  vi.resetModules()
  vi.stubGlobal('window', {
    localStorage: {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => stored.set(key, value),
      removeItem: (key: string) => stored.delete(key),
    },
  })
  return (await import('./vocabulary.ts')).useVocabularyStore
}

const IET: LookupResult = {
  word: 'iet',
  language: 'uk',
  translation: 'йти',
  description: { status: 'none', suggestions: [] },
  example: { status: 'none' },
}

beforeEach(() => stored.clear())

describe('dictionary', () => {
  it('survives clearing the recent words and restarting the app', async () => {
    const store = await openStore()
    store.getState().remember(IET)
    store.getState().addToDictionary(IET)
    store.getState().addToDictionary(IET)
    store.getState().clearHistory()

    const reopened = (await openStore()).getState()
    expect(reopened.history).toEqual([])
    expect(reopened.dictionary).toEqual([IET])
  })

  it('completes a word that was added while it was still loading', async () => {
    const store = await openStore()
    const loading: LookupProgress = { ...IET, description: { status: 'loading' } }
    store.getState().addToDictionary(loading)
    expect(store.getState().dictionary[0].description).toEqual({ status: 'failed' })

    store.getState().remember(IET)
    expect(store.getState().dictionary).toEqual([IET])
  })

  it('removes a word in one language only', async () => {
    const store = await openStore()
    const english: LookupResult = { ...IET, language: 'en', translation: 'go' }
    store.getState().addToDictionary(IET)
    store.getState().addToDictionary(english)
    store.getState().removeFromDictionary('iet', 'uk')
    expect(store.getState().dictionary).toEqual([english])
  })
})

describe('words saved by an earlier version', () => {
  it('keep their translation and get their description again', async () => {
    const description = { headword: 'iet', senses: [{ gloss: 'Virzīties.', label: null }] }
    const old = { ...IET, description: { status: 'found', description } }
    stored.set('latvio', JSON.stringify({ version: 1, state: { language: 'uk', history: [old] } }))

    const { history, dictionary } = (await openStore()).getState()
    expect(history).toEqual([{ ...IET, description: { status: 'failed' } }])
    expect(dictionary).toEqual([])
  })
})
