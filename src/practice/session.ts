import { create } from 'zustand'
import type { LookupResult } from '../lookup/types.ts'
import { keyOf, useVocabularyStore, type PracticeDirection } from '../store/vocabulary.ts'
import { toDay } from './calendar.ts'
import type { Grade } from './schedule.ts'

export const SESSION_SIZE = 20

export type Card = {
  /** See `keyOf`. */
  key: string
  /** The side shown first. */
  front: 'latvian' | 'translation'
}

export type Session = {
  /** The cards still to answer, the current one first. */
  queue: Card[]
  /** Cards answered correctly, in order. */
  done: Card[]
  /** Keys of the cards that were answered wrong at least once. */
  missed: string[]
  isRevealed: boolean
  /** Grows with every answer, so that a card that comes right back counts as a new one. */
  turn: number
  /** Extra practice, which leaves the schedule as it is. */
  isExtra: boolean
}

type SessionState = {
  session: Session | null
  start: (words: LookupResult[], options?: { isExtra?: boolean }) => void
  reveal: () => void
  answer: (grade: Grade) => void
  /** Takes out words that are no longer in the dictionary. */
  drop: (isGone: (key: string) => boolean) => void
  end: () => void
}

export function shuffle<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j]!, result[i]!]
  }
  return result
}

function frontOf(direction: PracticeDirection): Card['front'] {
  if (direction === 'mixed') return Math.random() < 0.5 ? 'latvian' : 'translation'
  return direction
}

/** The practice under way. Lives in memory only; every answer is stored right away. */
export const useSession = create<SessionState>()((set, get) => ({
  session: null,

  start: (words, { isExtra = false } = {}) => {
    if (words.length === 0) return
    const { direction } = useVocabularyStore.getState()
    // The most urgent words are picked first and only then shuffled.
    const queue = shuffle(words.slice(0, SESSION_SIZE)).map(
      (word): Card => ({ key: keyOf(word), front: frontOf(direction) }),
    )
    set({
      session: { queue, done: [], missed: [], isRevealed: false, turn: 0, isExtra },
    })
  },

  reveal: () =>
    set(({ session }) => ({ session: session && { ...session, isRevealed: true } })),

  answer: (grade) => {
    const { session } = get()
    const [card, ...rest] = session?.queue ?? []
    // A second tap on a button must not grade the next card, which is still hidden.
    if (!session || !card || !session.isRevealed) return

    const today = toDay(new Date())
    useVocabularyStore.getState().recordAnswer(card.key, session.isExtra ? null : grade, today)

    const isMissed = grade === 'again'
    set({
      session: {
        ...session,
        queue: isMissed ? [...rest, card] : rest,
        done: isMissed ? session.done : [...session.done, card],
        missed:
          isMissed && !session.missed.includes(card.key)
            ? [...session.missed, card.key]
            : session.missed,
        isRevealed: false,
        turn: session.turn + 1,
      },
    })
  },

  drop: (isGone) => {
    const { session } = get()
    if (!session) return
    const keep = (card: Card) => !isGone(card.key)
    if ([...session.queue, ...session.done].every(keep)) return
    const queue = session.queue.filter(keep)
    const done = session.done.filter(keep)
    if (queue.length + done.length === 0) {
      set({ session: null })
      return
    }
    set({
      session: {
        ...session,
        queue,
        done,
        missed: session.missed.filter((key) => !isGone(key)),
        isRevealed: session.isRevealed && queue[0] === session.queue[0],
      },
    })
  },

  end: () => set({ session: null }),
}))
