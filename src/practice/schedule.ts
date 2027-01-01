import { addDays, type Day } from './calendar.ts'

/** What is known about how well a word is remembered. A word never practised has none. */
export type Review = {
  /** Days until the next review, counted from the last one. 0 after a mistake. */
  interval: number
  /** How much the interval grows after a correct answer. */
  ease: number
  due: Day
}

export type Grade = 'again' | 'good' | 'easy'
export type Stage = 'new' | 'learning' | 'known'

const FIRST_EASE = 2.5
/** For a word that was easy the very first time. After a mistake it has to start small. */
const FIRST_EASY_INTERVAL = 4
const MIN_EASE = 1.3
const MAX_EASE = 3
const MAX_INTERVAL = 365
/** A word remembered after three weeks counts as known. */
const KNOWN_INTERVAL = 21

function clampInterval(days: number): number {
  return Math.min(MAX_INTERVAL, Math.round(days))
}

function goodInterval(interval: number, ease: number): number {
  if (interval === 0) return 1
  if (interval === 1) return 3
  return clampInterval(Math.max(interval + 1, interval * ease))
}

function easyInterval(interval: number, ease: number): number {
  return clampInterval(Math.max(goodInterval(interval, ease) + 1, interval * ease * 1.3))
}

/** A small version of SM-2, counting in whole days. */
export function grade(review: Review | undefined, answer: Grade, today: Day): Review {
  const interval = review?.interval ?? 0
  const ease = review?.ease ?? FIRST_EASE

  if (answer === 'again') {
    // Only forgetting makes a word harder, not failing to learn it in the first place.
    const nextEase = interval > 0 ? Math.max(MIN_EASE, ease - 0.2) : ease
    return { interval: 0, ease: nextEase, due: today }
  }
  if (answer === 'good') {
    const next = goodInterval(interval, ease)
    return { interval: next, ease, due: addDays(today, next) }
  }
  const next = review ? easyInterval(interval, ease) : FIRST_EASY_INTERVAL
  // Knowing a word minutes after it was forgotten doesn't make it an easy one.
  const nextEase = review?.interval === 0 ? ease : Math.min(MAX_EASE, ease + 0.15)
  return { interval: next, ease: nextEase, due: addDays(today, next) }
}

export function isDue(review: Review | undefined, today: Day): boolean {
  return review === undefined || review.due <= today
}

export function stageOf(review: Review | undefined): Stage {
  if (!review) return 'new'
  return review.interval >= KNOWN_INTERVAL ? 'known' : 'learning'
}

/** From 0 for a new word to 4 for a known one. */
export function strengthOf(review: Review | undefined): number {
  if (!review) return 0
  return 1 + [3, 7, KNOWN_INTERVAL].filter((days) => review.interval >= days).length
}

/** Days in a row with at least one answer. Today only counts once it has one. */
export function streakOf(activity: Record<Day, number>, today: Day): number {
  let day = activity[today] ? today : addDays(today, -1)
  let streak = 0
  while (activity[day]) {
    streak += 1
    day = addDays(day, -1)
  }
  return streak
}
