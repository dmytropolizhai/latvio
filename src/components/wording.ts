import type { Stage } from '../practice/schedule.ts'

export const STAGE_NAMES = {
  new: 'New',
  learning: 'Learning',
  known: 'Known',
} as const satisfies Record<Stage, string>

/** "1 word", "2 words". */
export function countOf(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`
}

export function inDays(days: number): string {
  return days <= 1 ? 'tomorrow' : `in ${days} days`
}
