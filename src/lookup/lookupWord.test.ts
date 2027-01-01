import { expect, it, vi } from 'vitest'
import { getLanguage } from '../domain/languages.ts'
import type { DescriptionSearch } from './tezaurs.ts'
import type { LookupProgress, LookupResult } from './types.ts'

const findDescription = vi.fn<() => Promise<DescriptionSearch>>()
vi.mock('./tezaurs.ts', () => ({ findDescription }))
vi.mock('./mymemory.ts', () => ({ translate: async () => 'йти' }))
vi.mock('./tatoeba.ts', () => ({ findSentence: async () => null }))
vi.mock('./wiktionary.ts', () => ({ findUsage: async () => null }))
const { lookupWord } = await import('./lookupWord.ts')

const SAVED: LookupResult = {
  word: 'iet',
  language: 'uk',
  translation: 'йти',
  description: {
    status: 'found',
    description: {
      headword: 'iet',
      senses: [{ gloss: 'Virzīties.', label: null }],
      similar: [],
      otherBases: [],
      conjugation: null,
      isPartial: true,
    },
  },
  example: { status: 'none' },
}
const { signal } = new AbortController()
const lookup = (onProgress?: (progress: LookupProgress) => void, saved?: LookupResult) =>
  lookupWord('iet', getLanguage('uk'), signal, onProgress, saved)

it('keeps a partial description when a better one is not to be had', async () => {
  findDescription.mockRejectedValueOnce(new Error('offline'))
  expect((await lookup(undefined, SAVED)).description).toEqual(SAVED.description)

  // The page is there but can't be read.
  findDescription.mockResolvedValueOnce({ description: null, suggestions: [] })
  expect((await lookup(undefined, SAVED)).description).toEqual(SAVED.description)
})

it('shows what is saved while the rest is on its way', async () => {
  findDescription.mockResolvedValue({ description: null, suggestions: ['iets'] })
  const steps: string[] = []
  await lookup((progress) => steps.push(progress.description.status), SAVED)
  expect(steps[0]).toBe('found')

  steps.length = 0
  const fresh = await lookup((progress) => steps.push(progress.description.status))
  expect(steps[0]).toBe('loading')
  expect(fresh.description).toEqual({ status: 'none', suggestions: ['iets'] })
})
