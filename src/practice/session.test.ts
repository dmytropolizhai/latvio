import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { LookupResult } from '../lookup/types.ts'

vi.stubGlobal('window', {
  localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
})
const { useVocabularyStore } = await import('../store/vocabulary.ts')
const { DOUBLE_TAP_MS, SESSION_SIZE, useSession } = await import('./session.ts')
const { summarizeDeck } = await import('./deck.ts')

function word(text: string): LookupResult {
  return {
    word: text,
    language: 'uk',
    translation: `(${text})`,
    description: { status: 'none', suggestions: [] },
    example: { status: 'none' },
  }
}

const WORDS = ['iet', 'māja', 'saule'].map(word)
const session = () => useSession.getState().session!
const { start, drop, end, ...tap } = useSession.getState()
const reveal = () => {
  vi.advanceTimersByTime(DOUBLE_TAP_MS)
  tap.reveal()
}
const answer = (...args: Parameters<typeof tap.answer>) => {
  vi.advanceTimersByTime(DOUBLE_TAP_MS)
  tap.answer(...args)
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2027, 0, 1, 12) })
  end()
  useVocabularyStore.setState({ dictionary: WORDS, reviews: {}, activity: {}, direction: 'latvian' })
})

describe('a session', () => {
  it('asks a forgotten card again until it is known', () => {
    start(WORDS)
    const first = session().queue[0].key
    reveal()
    answer('again')
    expect(session().queue.map((card) => card.key).at(-1)).toBe(first)

    while (session().queue.length > 0) {
      reveal()
      answer('good')
    }
    expect(session().done).toHaveLength(3)
    expect(session().missed).toEqual([first])

    const { reviews, activity } = useVocabularyStore.getState()
    expect(Object.values(reviews).map((review) => review.interval)).toEqual([1, 1, 1])
    expect(Object.values(activity)).toEqual([4])
  })

  it('ignores the second tap of a double tap that brings it back on screen', () => {
    start(WORDS)
    vi.advanceTimersByTime(60_000)
    useSession.getState().resume()
    tap.reveal()
    expect(session().isRevealed).toBe(false)
    reveal()
    expect(session().isRevealed).toBe(true)
  })

  it('ignores an answer to a card that is not turned yet', () => {
    start(WORDS)
    reveal()
    answer('good')
    answer('good')
    expect(session().done).toHaveLength(1)
  })

  it('takes a double tap for a single one', () => {
    start(WORDS)
    reveal()
    tap.answer('good')
    expect(session().done).toHaveLength(0)
    expect(session().isRevealed).toBe(true)

    answer('good')
    tap.reveal()
    expect(session().done).toHaveLength(1)
    expect(session().isRevealed).toBe(false)
  })

  it('leaves the schedule alone in extra practice', () => {
    start(WORDS, { isExtra: true })
    reveal()
    answer('good')
    expect(useVocabularyStore.getState().reviews).toEqual({})
    expect(Object.values(useVocabularyStore.getState().activity)).toEqual([1])
  })

  it('takes the most urgent words when there are too many', () => {
    const many = Array.from({ length: SESSION_SIZE + 5 }, (_, index) => word(`w${index}`))
    start(many)
    const expected = many.slice(0, SESSION_SIZE).map((entry) => `uk:${entry.word}`)
    expect(session().queue.map((card) => card.key).sort()).toEqual(expected.sort())
  })

  it('goes on without a word that was removed, and hides the next answer', () => {
    start(WORDS)
    reveal()
    const [gone, next] = session().queue
    drop((key) => key === gone.key)
    expect(session().queue[0]).toEqual(next)
    expect(session().isRevealed).toBe(false)

    drop(() => true)
    expect(useSession.getState().session).toBeNull()
  })
})

describe('summarizeDeck', () => {
  const TODAY = '2027-01-10'
  const review = (due: string, interval = 1) => ({ interval, ease: 2.5, due })

  it('puts the longest overdue first and then new words, oldest first', () => {
    const deck = summarizeDeck(
      ['newest', 'older', 'overdue', 'today', 'later'].map(word),
      {
        'uk:overdue': review('2027-01-02'),
        'uk:today': review(TODAY, 30),
        'uk:later': review('2027-01-12'),
      },
      TODAY,
    )
    expect(deck.due.map((entry) => entry.word)).toEqual(['overdue', 'today', 'older', 'newest'])
    expect(deck.stages).toEqual({ new: 2, learning: 2, known: 1 })
    expect(deck.next).toBeNull()
  })

  it('says when words come up next', () => {
    const deck = summarizeDeck(
      WORDS,
      {
        'uk:iet': review('2027-01-12'),
        'uk:māja': review('2027-01-12'),
        'uk:saule': review('2027-01-20'),
      },
      TODAY,
    )
    expect(deck.next).toEqual({ day: '2027-01-12', count: 2 })
  })
})
