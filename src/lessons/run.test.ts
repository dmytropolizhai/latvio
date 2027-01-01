import { expect, it } from 'vitest'
import { LESSONS, type LessonWord } from './course.ts'
import { advance, canAdvance, choose, isFinished, startRun, type Run } from './run.ts'

const lesson = LESSONS[0]!

function wrongOption(run: Run): LessonWord {
  const step = run.queue[0]!
  if (step.kind !== 'choose') throw new Error('not a question')
  return step.options.find((option) => option !== step.word)!
}

/** Takes every step, answering right. */
function finish(run: Run): Run {
  while (!isFinished(run)) {
    const step = run.queue[0]!
    run = advance(step.kind === 'choose' ? choose(run, step.word) : run)
  }
  return run
}

it('shows every word before it asks for it, and asks for each both ways', () => {
  const { queue } = startRun(lesson)
  for (const word of lesson.words) {
    const kinds = queue.filter((step) => step.word === word).map((step) => step.kind === 'choose' ? step.ask : step.kind)
    expect(kinds).toEqual(['learn', 'meaning', 'latvian'])
  }
  expect(queue).toHaveLength(lesson.words.length * 3)
})

it('offers the right answer once, among other words of the lesson', () => {
  for (const step of startRun(lesson).queue) {
    if (step.kind !== 'choose') continue
    expect(step.options).toHaveLength(4)
    expect(new Set(step.options).size).toBe(4)
    expect(step.options).toContain(step.word)
    for (const option of step.options) expect(lesson.words).toContain(option)
  }
})

it('makes do with the words of a short lesson', () => {
  const short = { ...lesson, words: lesson.words.slice(0, 2) }
  for (const step of startRun(short).queue) {
    if (step.kind === 'choose') expect(step.options).toHaveLength(2)
  }
})

it('waits for an answer before it leaves a question', () => {
  let run = startRun(lesson)
  while (run.queue[0]!.kind === 'learn') run = advance(run)
  expect(canAdvance(run)).toBe(false)
  expect(advance(run)).toBe(run)
})

it('keeps the first answer to a question', () => {
  let run = startRun(lesson)
  while (run.queue[0]!.kind === 'learn') run = advance(run)
  const word = run.queue[0]!.word
  const answered = choose(run, wrongOption(run))
  expect(choose(answered, word)).toBe(answered)
  expect(answered.missed).toEqual([word.lv])
  expect(answered.answerCount).toBe(1)
})

it('asks again at the end for what was answered wrong', () => {
  let run = startRun(lesson)
  while (run.queue[0]!.kind === 'learn') run = advance(run)
  const missed = run.queue[0]!
  const total = run.doneCount + run.queue.length

  run = advance(choose(run, wrongOption(run)))
  expect(run.queue.at(-1)).toMatchObject({ word: missed.word, kind: 'choose' })
  expect(run.doneCount + run.queue.length).toBe(total)
  expect(run.picked).toBeNull()

  run = finish(run)
  expect(run.doneCount).toBe(total)
  expect(run.missed).toEqual([missed.word.lv])
  expect(run.answerCount).toBe(lesson.words.length * 2 + 1)
})
