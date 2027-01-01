import { shuffle } from '../practice/session.ts'
import type { Lesson, LessonWord } from './course.ts'

/** New words are shown this many at a time, then asked for. */
const GROUP_SIZE = 3
const OPTION_COUNT = 4

export type Step =
  /** Shows a new word with what it means. */
  | { kind: 'learn'; word: LessonWord }
  /** Asks for the meaning of a Latvian word, or for the Latvian word. One of `options` is `word`. */
  | { kind: 'choose'; word: LessonWord; ask: 'meaning' | 'latvian'; options: LessonWord[] }

/** A lesson under way. Lives in the page: leaving the lesson gives it up. */
export type Run = {
  /** The steps still to take, the current one first. */
  queue: Step[]
  doneCount: number
  /** What was chosen in the current step, until the run moves on. */
  picked: LessonWord | null
  /** Latvian words that were answered wrong at least once. */
  missed: string[]
  /** How many questions were answered, right or wrong. */
  answerCount: number
  /** Grows with every step, so that a question that comes right back counts as a new one. */
  turn: number
}

function question(
  word: LessonWord,
  ask: 'meaning' | 'latvian',
  lesson: Lesson,
  random: () => number,
): Step {
  const others = shuffle(
    lesson.words.filter((other) => other !== word),
    random,
  ).slice(0, OPTION_COUNT - 1)
  return { kind: 'choose', word, ask, options: shuffle([word, ...others], random) }
}

/**
 * A few new words, then their meanings, and so on through the lesson. At the end
 * every word is asked for the other way round, which is the harder direction.
 */
export function startRun(lesson: Lesson, random: () => number = Math.random): Run {
  const queue: Step[] = []
  for (let start = 0; start < lesson.words.length; start += GROUP_SIZE) {
    const group = lesson.words.slice(start, start + GROUP_SIZE)
    queue.push(...group.map((word): Step => ({ kind: 'learn', word })))
    queue.push(...shuffle(group, random).map((word) => question(word, 'meaning', lesson, random)))
  }
  queue.push(...shuffle(lesson.words, random).map((word) => question(word, 'latvian', lesson, random)))
  return { queue, doneCount: 0, picked: null, missed: [], answerCount: 0, turn: 0 }
}

/** Whether the current step can be left: a question needs an answer first. */
export function canAdvance({ queue, picked }: Run): boolean {
  return queue[0]?.kind === 'learn' || picked !== null
}

export function isFinished(run: Run): boolean {
  return run.queue.length === 0
}

/** Answers the current question. The first answer counts. */
export function choose(run: Run, option: LessonWord): Run {
  const step = run.queue[0]
  if (step?.kind !== 'choose' || run.picked) return run
  const isMissed = option !== step.word && !run.missed.includes(step.word.lv)
  return {
    ...run,
    picked: option,
    missed: isMissed ? [...run.missed, step.word.lv] : run.missed,
    answerCount: run.answerCount + 1,
  }
}

/** Goes on to the next step. A question answered wrong comes back at the end, with its options mixed anew. */
export function advance(run: Run, random: () => number = Math.random): Run {
  const [step, ...rest] = run.queue
  if (!step || !canAdvance(run)) return run
  const isMissed = step.kind === 'choose' && run.picked !== step.word
  return {
    ...run,
    queue: isMissed ? [...rest, { ...step, options: shuffle(step.options, random) }] : rest,
    doneCount: isMissed ? run.doneCount : run.doneCount + 1,
    picked: null,
    turn: run.turn + 1,
  }
}
