import { IonButton, IonContent, IonHeader, IonPage, IonTitle, IonToolbar } from '@ionic/react'
import { useRef, useState } from 'react'
import { Cloth } from '../cloth/Cloth.tsx'
import { Result } from '../components/Result.tsx'
import { SearchForm } from '../components/SearchForm.tsx'
import { UpdateCard } from '../components/UpdateCard.tsx'
import { WordLists } from '../components/WordLists.tsx'
import type { TargetLanguageCode } from '../domain/languages.ts'
import { normalizeWord } from '../lookup/text.ts'
import type { LookupErrorKind, LookupProgress } from '../lookup/types.ts'
import { useLookup } from '../lookup/useLookup.ts'
import { findSaved, useVocabularyStore } from '../store/vocabulary.ts'

const ERROR_MESSAGES = {
  network: 'No internet connection. Check your connection and try again.',
  quota: 'The free translation service has reached its daily limit. Try again tomorrow.',
  service: "The translation service didn't answer properly. Try again in a moment.",
} as const satisfies Record<LookupErrorKind, string>

export function HomePage() {
  const language = useVocabularyStore((store) => store.language)
  const history = useVocabularyStore((store) => store.history)
  const dictionary = useVocabularyStore((store) => store.dictionary)
  const setLanguage = useVocabularyStore((store) => store.setLanguage)
  const clearHistory = useVocabularyStore((store) => store.clearHistory)
  const addToDictionary = useVocabularyStore((store) => store.addToDictionary)
  const removeFromDictionary = useVocabularyStore((store) => store.removeFromDictionary)

  const content = useRef<HTMLIonContentElement>(null)
  const [query, setQuery] = useState('')
  const { state, lookup } = useLookup()
  const isBusy =
    state.status === 'loading' ||
    (state.status === 'success' &&
      (state.result.description.status === 'loading' || state.result.example.status === 'loading'))
  const isFirstVisit =
    state.status === 'idle' && history.length === 0 && dictionary.length === 0

  function changeLanguage(next: TargetLanguageCode) {
    setLanguage(next)
    if (state.status !== 'idle') void lookup(state.word, next)
  }

  function show(word: string, wordLanguage: TargetLanguageCode) {
    setQuery(word)
    setLanguage(wordLanguage)
    void lookup(word, wordLanguage)
    // The word was tapped further down; its answer appears at the top.
    void content.current?.scrollToTop(300)
  }

  function isInDictionary({ word, language }: LookupProgress) {
    return findSaved(dictionary, word, language) !== undefined
  }

  function toggleDictionary(result: LookupProgress) {
    if (isInDictionary(result)) removeFromDictionary(result.word, result.language)
    else addToDictionary(result)
  }

  return (
    <IonPage>
      <IonHeader className="ion-no-border">
        <IonToolbar>
          <IonTitle>Latvio</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent ref={content}>
        <main className="home">
          <UpdateCard />
          <Cloth
            word={normalizeWord(query) || 'latvio'}
            size={isFirstVisit ? 'tall' : state.status === 'idle' ? 'medium' : 'line'}
            isWeaving={isBusy}
          />

          <div className="column">
            <SearchForm
              query={query}
              language={language}
              isTranslating={state.status === 'loading'}
              onQueryChange={setQuery}
              onLanguageChange={changeLanguage}
              onSubmit={() => void lookup(query, language)}
            />

            {isFirstVisit && (
              <p className="hint">
                Type a Latvian word to see its translation, meaning and an example sentence.
              </p>
            )}

            <div className="answers">
              <div aria-live="polite">
                {state.status === 'success' && (
                  <Result
                    result={state.result}
                    isInDictionary={isInDictionary(state.result)}
                    onToggleDictionary={() => toggleDictionary(state.result)}
                    onWord={(word) => show(normalizeWord(word), state.result.language)}
                    onRetry={() => void lookup(state.word, state.result.language)}
                  />
                )}

                {state.status === 'error' && (
                  <section className="failure">
                    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M12 7.500v5.500M12 16.500v.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z" />
                    </svg>
                    <div>
                      <p>{ERROR_MESSAGES[state.kind]}</p>
                      <IonButton
                        className="text-button"
                        fill="clear"
                        onClick={() => void lookup(state.word, language)}
                      >
                        Try again
                      </IonButton>
                    </div>
                  </section>
                )}
              </div>

              <WordLists
                history={history}
                dictionary={dictionary}
                onSelect={(entry) => show(entry.word, entry.language)}
                onClearHistory={clearHistory}
              />
            </div>
          </div>
        </main>
      </IonContent>
    </IonPage>
  )
}
