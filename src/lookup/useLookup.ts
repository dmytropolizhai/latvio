import { useCallback, useEffect, useRef, useState } from 'react'
import { getLanguage, type TargetLanguageCode } from '../domain/languages.ts'
import { findKnown, useVocabularyStore } from '../store/vocabulary.ts'
import { lookupWord } from './lookupWord.ts'
import { normalizeWord } from './text.ts'
import { isComplete, LookupError, type LookupErrorKind, type LookupProgress } from './types.ts'

export type LookupState =
  | { status: 'idle' }
  | { status: 'loading'; word: string }
  | { status: 'success'; word: string; result: LookupProgress }
  | { status: 'error'; word: string; kind: LookupErrorKind }

/**
 * Runs lookups one at a time: a new one cancels the one in flight.
 * Words in the history or the dictionary are answered from there without a network call.
 *
 * A word is remembered as soon as it is translated. The rest is filled in when it
 * arrives, even if the user has gone back by then: a flashcard needs it too.
 */
export function useLookup() {
  const [state, setState] = useState<LookupState>({ status: 'idle' })
  const inFlight = useRef<{ controller: AbortController; isTranslated: boolean } | null>(null)

  // Without a translation there is nothing to remember yet, so leaving gives the word up.
  useEffect(
    () => () => {
      if (!inFlight.current?.isTranslated) inFlight.current?.controller.abort()
    },
    [],
  )

  const lookup = useCallback(async (input: string, language: TargetLanguageCode) => {
    inFlight.current?.controller.abort()
    inFlight.current = null

    const word = normalizeWord(input)
    if (!word) {
      setState({ status: 'idle' })
      return
    }

    const vocabulary = useVocabularyStore.getState()
    const { remember, complete } = vocabulary
    const saved = findKnown(vocabulary, word, language)
    if (saved && isComplete(saved)) {
      remember(saved)
      setState({ status: 'success', word, result: saved })
      return
    }

    const controller = new AbortController()
    const current = { controller, isTranslated: false }
    inFlight.current = current
    setState({ status: 'loading', word })

    try {
      await lookupWord(
        word,
        getLanguage(language),
        controller.signal,
        (progress) => {
          if (current.isTranslated) complete(progress)
          else remember(progress)
          current.isTranslated = true
          setState({ status: 'success', word, result: progress })
        },
        saved,
      )
    } catch (error) {
      if (controller.signal.aborted) return
      // The other parts are of no use without a translation.
      controller.abort()
      const kind = error instanceof LookupError ? error.kind : 'service'
      setState({ status: 'error', word, kind })
    } finally {
      if (inFlight.current === current) inFlight.current = null
    }
  }, [])

  const isRunning = useCallback(() => inFlight.current !== null, [])

  return { state, lookup, isRunning }
}
