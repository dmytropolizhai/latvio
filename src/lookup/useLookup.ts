import { useCallback, useRef, useState } from 'react'
import { getLanguage, type TargetLanguageCode } from '../domain/languages.ts'
import { findSaved, useVocabularyStore } from '../store/vocabulary.ts'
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
  const inFlight = useRef<AbortController | null>(null)

  const lookup = useCallback(async (input: string, language: TargetLanguageCode) => {
    inFlight.current?.abort()
    inFlight.current = null

    const word = normalizeWord(input)
    if (!word) {
      setState({ status: 'idle' })
      return
    }

    const { history, dictionary, remember, complete } = useVocabularyStore.getState()
    const saved = findSaved([...history, ...dictionary], word, language)
    if (saved && isComplete(saved)) {
      remember(saved)
      setState({ status: 'success', word, result: saved })
      return
    }

    const controller = new AbortController()
    inFlight.current = controller
    setState({ status: 'loading', word })

    let isRemembered = false
    try {
      const result = await lookupWord(
        word,
        getLanguage(language),
        controller.signal,
        (progress) => {
          if (!isRemembered) remember(progress)
          isRemembered = true
          setState({ status: 'success', word, result: progress })
        },
        saved,
      )
      complete(result)
      setState({ status: 'success', word, result })
    } catch (error) {
      if (controller.signal.aborted) return
      const kind = error instanceof LookupError ? error.kind : 'service'
      setState({ status: 'error', word, kind })
    }
  }, [])

  return { state, lookup }
}
