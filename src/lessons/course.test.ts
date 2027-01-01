import { expect, it } from 'vitest'
import { TARGET_LANGUAGES } from '../domain/languages.ts'
import { normalizeWord } from '../lookup/text.ts'
import { COURSE, LESSONS, findLesson, nextLesson } from './course.ts'

it('has an id of its own for every lesson', () => {
  const ids = LESSONS.map((lesson) => lesson.id)
  expect(new Set(ids).size).toBe(ids.length)
  expect(COURSE.every((unit) => unit.lessons.length > 0)).toBe(true)
})

it('writes Latvian the way the dictionary keeps it, and teaches a word once', () => {
  const words = LESSONS.flatMap((lesson) => lesson.words.map((word) => word.lv))
  for (const word of words) expect(normalizeWord(word)).toBe(word)
  expect(new Set(words).size).toBe(words.length)
})

it('translates every word into every language', () => {
  for (const lesson of LESSONS) {
    for (const word of lesson.words) {
      for (const { code } of TARGET_LANGUAGES) {
        expect(word[code]?.trim(), `${word.lv} in ${code}`).toBeTruthy()
        expect(word[code], `${word.lv} in ${code}`).toBe(word[code].trim().normalize('NFC'))
      }
    }
  }
})

// The other words of a lesson are the wrong answers, so none may be right too.
it('has no two words with the same translation in a lesson', () => {
  for (const lesson of LESSONS) {
    expect(lesson.words.length).toBeGreaterThanOrEqual(2)
    for (const { code } of TARGET_LANGUAGES) {
      const translations = lesson.words.map((word) => word[code].toLowerCase())
      expect(new Set(translations).size, `${lesson.id} in ${code}`).toBe(translations.length)
    }
  }
})

it('leads from the first lesson to the last', () => {
  expect(nextLesson({})).toBe(LESSONS[0])
  expect(nextLesson({ [LESSONS[0]!.id]: '2027-01-01' })).toBe(LESSONS[1])
  // One that was skipped comes before the ones further on.
  expect(nextLesson({ [LESSONS[1]!.id]: '2027-01-01' })).toBe(LESSONS[0])
  const all = Object.fromEntries(LESSONS.map((lesson) => [lesson.id, '2027-01-01']))
  expect(nextLesson(all)).toBeUndefined()
  expect(findLesson(LESSONS[2]!.id)).toBe(LESSONS[2])
  expect(findLesson('constructor')).toBeUndefined()
})
