import { expect, it, vi } from 'vitest'
import type { LookupResult } from '../lookup/types.ts'

vi.stubGlobal('window', {
  localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
})
const { viewDictionary } = await import('./dictionaryView.ts')

const WORDS = [
  ['zāle', 'трава'],
  ['grāmata', 'книга'],
  ['čaklis', 'старанний'],
  ['cena', 'ціна'],
].map(
  ([word, translation]): LookupResult => ({
    word,
    translation,
    language: 'uk',
    description: { status: 'none', suggestions: [] },
    example: { status: 'none' },
  }),
)
const ALL = { search: '', stage: 'all', order: 'newest' } as const
const view = (change: object, reviews = {}) =>
  viewDictionary(WORDS, reviews, { ...ALL, ...change }).map((entry) => entry.word)

it('searches words and translations, with or without diacritics', () => {
  expect(view({ search: ' Gramata ' })).toEqual(['grāmata'])
  expect(view({ search: 'КНИ' })).toEqual(['grāmata'])
  expect(view({ search: 'xyz' })).toEqual([])
})

it('sorts by the Latvian alphabet without changing the saved order', () => {
  expect(view({ order: 'alphabet' })).toEqual(['cena', 'čaklis', 'grāmata', 'zāle'])
  expect(view({})).toEqual(['zāle', 'grāmata', 'čaklis', 'cena'])
})

it('shows one stage at a time', () => {
  const reviews = { 'uk:cena': { interval: 30, ease: 2.5, due: '2027-01-01' } }
  expect(view({ stage: 'known' }, reviews)).toEqual(['cena'])
  expect(view({ stage: 'new' }, reviews)).not.toContain('cena')
})
