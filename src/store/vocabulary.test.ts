import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Conjugation, LookupProgress, LookupResult } from '../lookup/types.ts'

const stored = new Map<string, string>()

async function openStore() {
  vi.resetModules()
  vi.stubGlobal('window', {
    localStorage: {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => stored.set(key, value),
      removeItem: (key: string) => stored.delete(key),
    },
  })
  return (await import('./vocabulary.ts')).useVocabularyStore
}

const IET: LookupResult = {
  word: 'iet',
  language: 'uk',
  translation: 'йти',
  description: { status: 'none', suggestions: [] },
  example: { status: 'none' },
}

beforeEach(() => stored.clear())

describe('dictionary', () => {
  it('survives clearing the recent words and restarting the app', async () => {
    const store = await openStore()
    store.getState().remember(IET)
    store.getState().addToDictionary(IET)
    store.getState().addToDictionary(IET)
    store.getState().clearHistory()

    const reopened = (await openStore()).getState()
    expect(reopened.history).toEqual([])
    expect(reopened.dictionary).toEqual([IET])
  })

  it('completes a word that was added while it was still loading', async () => {
    const store = await openStore()
    const loading: LookupProgress = { ...IET, description: { status: 'loading' } }
    store.getState().addToDictionary(loading)
    expect(store.getState().dictionary[0].description).toEqual({ status: 'failed' })

    store.getState().complete(IET)
    expect(store.getState().dictionary).toEqual([IET])
    // Arrived after the recent words were cleared.
    expect(store.getState().history).toEqual([])
  })

  it('removes a word in one language only', async () => {
    const store = await openStore()
    const english: LookupResult = { ...IET, language: 'en', translation: 'go' }
    store.getState().addToDictionary(IET)
    store.getState().addToDictionary(english)
    store.getState().removeFromDictionary('iet', 'uk')
    expect(store.getState().dictionary).toEqual([english])
  })
})

describe('words saved by an earlier version', () => {
  it('keep their description until the full one is fetched', async () => {
    const description = { headword: 'iet', senses: [{ gloss: 'Virzīties.', label: null }] }
    const old = { ...IET, description: { status: 'found', description } }
    stored.set('latvio', JSON.stringify({ version: 1, state: { language: 'uk', history: [old] } }))

    const { history, dictionary } = (await openStore()).getState()
    expect(history).toEqual([
      {
        ...IET,
        description: {
          status: 'found',
          description: {
            ...description,
            similar: [],
            otherBases: [],
            conjugation: null,
            isPartial: true,
          },
        },
      },
    ])
    expect(dictionary).toEqual([])
  })

  it('have a garbled translation repaired, however often it was encoded', async () => {
    const garble = (text: string) => String.fromCharCode(...new TextEncoder().encode(text))
    const dictionary = [{ ...IET, translation: garble(garble('йти')) }]
    stored.set('latvio', JSON.stringify({ version: 1, state: { language: 'uk', dictionary } }))
    expect((await openStore()).getState().dictionary[0].translation).toBe('йти')
  })

  it('are described anew when nothing was found then', async () => {
    const old = { version: 1, state: { language: 'uk', history: [IET] } }
    stored.set('latvio', JSON.stringify(old))
    expect((await openStore()).getState().history[0].description.status).toBe('failed')
  })

  it('differ from those saved by this one, which stay as they are', async () => {
    const store = await openStore()
    store.getState().remember(IET)
    expect((await openStore()).getState().history).toEqual([IET])
  })
})

describe('practice', () => {
  const key = 'uk:iet'

  it('is kept when the app restarts and when a word leaves the dictionary', async () => {
    const store = await openStore()
    store.getState().addToDictionary(IET)
    store.getState().recordAnswer(key, 'good', '2027-01-01')
    store.getState().removeFromDictionary('iet', 'uk')

    const reopened = (await openStore()).getState()
    expect(reopened.reviews[key]).toEqual({ interval: 1, ease: 2.5, due: '2027-01-02' })
    expect(reopened.activity).toEqual({ '2027-01-01': 1 })
  })

  it('is not reset when the word is looked up again', async () => {
    const store = await openStore()
    store.getState().addToDictionary(IET)
    store.getState().recordAnswer(key, 'easy', '2027-01-01')
    store.getState().remember(IET)
    expect(store.getState().reviews[key].interval).toBe(4)
  })

  it('drops damaged reviews and days instead of failing to start', async () => {
    stored.set(
      'latvio',
      JSON.stringify({
        version: 1,
        state: {
          dictionary: [IET, null, { word: 'x' }],
          reviews: { [key]: { interval: null, ease: 2.5, due: 'soon' }, 'uk:x': null },
          activity: { yesterday: 3, '2027-01-01': 'many', '2027-01-02': 2 },
          direction: 'sideways',
          descriptionFormat: 2,
        },
      }),
    )
    const state = (await openStore()).getState()
    expect(state.dictionary).toEqual([IET])
    expect(state.reviews).toEqual({})
    expect(state.activity).toEqual({ '2027-01-02': 2 })
    expect(state.direction).toBe('latvian')
  })
})

describe('what is known about a word', () => {
  const failed: LookupResult = {
    ...IET,
    description: { status: 'failed' },
    example: { status: 'failed' },
  }

  it('is not lost when a slower lookup of the same word fails', async () => {
    const store = await openStore()
    store.getState().remember(IET)
    store.getState().addToDictionary(IET)
    store.getState().remember(failed)
    store.getState().complete(failed)
    expect(store.getState().history).toEqual([IET])
    expect(store.getState().dictionary).toEqual([IET])
  })

  it('is stored part by part', async () => {
    const store = await openStore()
    store.getState().remember({ ...IET, description: { status: 'loading' }, example: { status: 'loading' } })
    store.getState().complete({ ...IET, example: { status: 'loading' } })
    expect(store.getState().history).toEqual([{ ...IET, example: { status: 'failed' } }])
  })

  it('keeps a conjugation that a later, partial answer lacks', async () => {
    const { mergeDescriptions } = await import('../lookup/types.ts')
    const partial = (headword: string, conjugation: Conjugation | null) => ({
      status: 'found' as const,
      description: {
        headword,
        senses: [],
        similar: [],
        otherBases: [],
        conjugation,
        isPartial: true,
      },
    })
    const conjugation = { infinitive: 'varēt' } as Conjugation
    expect(mergeDescriptions(partial('varēt', conjugation), partial('vara', null))).toEqual(
      partial('vara', conjugation),
    )
  })

  it('keeps a description when a slower lookup finds none', async () => {
    const store = await openStore()
    const description = {
      status: 'found' as const,
      description: { headword: 'iet', senses: [], similar: [], otherBases: [], conjugation: null },
    }
    store.setState({ history: [{ ...IET, description }] })
    store.getState().complete(IET)
    expect(store.getState().history[0].description).toEqual(description)
  })

  it('is not lost when an old page adds the word', async () => {
    const store = await openStore()
    store.setState({ history: [IET] })
    store.getState().addToDictionary(failed)
    expect(store.getState().dictionary).toEqual([IET])
  })

  it('is taken from wherever there is more of it', async () => {
    const store = await openStore()
    const { findKnown } = await import('./vocabulary.ts')
    store.setState({ history: [failed], dictionary: [IET] })
    expect(findKnown(store.getState(), 'iet', 'uk')).toEqual(IET)

    store.setState({ history: [] })
    store.getState().restoreHistory([failed])
    expect(store.getState().history).toEqual([IET])

    store.setState({ dictionary: [] })
    store.getState().restoreToDictionary(failed, 0)
    expect(store.getState().dictionary).toEqual([IET])
  })
})

describe('undo', () => {
  const words = ['viens', 'divi', 'trīs'].map((word) => ({ ...IET, word }))

  it('puts a removed word back in its place, once', async () => {
    const store = await openStore()
    store.setState({ dictionary: words })
    store.getState().removeFromDictionary('divi', 'uk')
    store.getState().restoreToDictionary(words[1], 1)
    store.getState().restoreToDictionary(words[1], 1)
    expect(store.getState().dictionary).toEqual(words)
  })

  it('puts cleared words back below newer ones', async () => {
    const store = await openStore()
    store.setState({ history: words })
    const cleared = store.getState().clearHistory()
    store.getState().remember(words[2])
    store.getState().restoreHistory(cleared)
    expect(store.getState().history.map((entry) => entry.word)).toEqual(['trīs', 'viens', 'divi'])
  })
})

it('goes on when the device has no room left', async () => {
  const store = await openStore()
  const { useStorageFailure } = await import('./safeStorage.ts')
  window.localStorage.setItem = () => {
    throw new Error('QuotaExceededError')
  }
  store.getState().addToDictionary(IET)
  expect(store.getState().dictionary).toEqual([IET])
  expect(useStorageFailure.getState().hasFailed).toBe(true)
})

describe('lessons', () => {
  const LABDIEN: LookupResult = {
    word: 'labdien',
    language: 'uk',
    translation: 'добрий день',
    description: { status: 'failed' },
    example: { status: 'failed' },
  }
  const SVEIKI: LookupResult = { ...LABDIEN, word: 'sveiki', translation: 'привіт' }

  it('keep their words as flashcards, in the order of the lesson', async () => {
    const store = await openStore()
    store.getState().addToDictionary(IET)
    store.getState().finishLesson('greetings', [SVEIKI, LABDIEN], 12, '2027-01-02')

    const reopened = (await openStore()).getState()
    expect(reopened.lessons).toEqual({ greetings: '2027-01-02' })
    expect(reopened.dictionary).toEqual([LABDIEN, SVEIKI, IET])
    expect(reopened.activity).toEqual({ '2027-01-02': 12 })
  })

  it('leave a word alone that is in the dictionary already', async () => {
    const store = await openStore()
    const own: LookupResult = { ...SVEIKI, translation: 'вітаю', example: { status: 'none' } }
    store.getState().addToDictionary(own)
    store.getState().recordAnswer('uk:sveiki', 'good', '2027-01-01')
    const { reviews } = store.getState()

    store.getState().finishLesson('greetings', [SVEIKI, LABDIEN], 12, '2027-01-02')
    expect(store.getState().dictionary).toEqual([LABDIEN, own])
    expect(store.getState().reviews).toEqual(reviews)
  })

  it('keep what a lookup of the word has found', async () => {
    const store = await openStore()
    const lookedUp: LookupResult = { ...SVEIKI, translation: 'здоров', example: { status: 'none' } }
    store.getState().remember(lookedUp)
    store.getState().finishLesson('greetings', [SVEIKI], 2, '2027-01-02')
    expect(store.getState().dictionary).toEqual([{ ...SVEIKI, example: { status: 'none' } }])
  })

  it('keep the day they were first finished when taken again', async () => {
    const store = await openStore()
    store.getState().finishLesson('greetings', [SVEIKI], 2, '2027-01-02')
    store.getState().removeFromDictionary('sveiki', 'uk')
    store.getState().finishLesson('greetings', [SVEIKI], 2, '2027-01-05')

    const { lessons, dictionary, activity } = store.getState()
    expect(lessons).toEqual({ greetings: '2027-01-02' })
    expect(dictionary).toEqual([SVEIKI])
    expect(activity).toEqual({ '2027-01-02': 2, '2027-01-05': 2 })
  })

  it('are none for data saved before there were lessons, and damaged ones are dropped', async () => {
    stored.set('latvio', JSON.stringify({ version: 1, state: { language: 'uk', dictionary: [IET] } }))
    const before = (await openStore()).getState()
    expect(before.lessons).toEqual({})
    expect(before.dictionary).toHaveLength(1)

    stored.set(
      'latvio',
      JSON.stringify({ version: 1, state: { lessons: { greetings: '2027-01-02', family: 7, days: 'soon' } } }),
    )
    expect((await openStore()).getState().lessons).toEqual({ greetings: '2027-01-02' })
  })
})
