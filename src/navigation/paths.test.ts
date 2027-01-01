import { expect, it } from 'vitest'
import { lessonPath, rootTab, wordFromParam, wordPath } from './paths.ts'

it('carries any word through a path', () => {
  for (const word of ['grāmata', 'e-pasts', 'labdien draugs', "o'hara"]) {
    const param = wordPath('home', 'uk', word).split('/').at(-1)
    expect(wordFromParam(param)).toBe(word)
  }
  // Already decoded, or damaged.
  expect(wordFromParam('grāmata')).toBe('grāmata')
  expect(wordFromParam('%C4')).toBe('')
  expect(wordFromParam(undefined)).toBe('')
})

it('tells the first page of a tab from the pages further in', () => {
  expect(rootTab('/dictionary')).toBe('dictionary')
  expect(rootTab('/dictionary/word/uk/iet')).toBeNull()
  expect(rootTab('/lookup')).toBe('lookup')
  expect(rootTab(lessonPath('family'))).toBeNull()
})
