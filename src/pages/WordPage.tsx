import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonPage,
  IonTitle,
  IonToolbar,
  useIonRouter,
  useIonViewDidLeave,
  useIonViewWillEnter,
} from '@ionic/react'
import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Cloth } from '../cloth/Cloth.tsx'
import { Icon } from '../components/Icon.tsx'
import { Result } from '../components/Result.tsx'
import { SearchForm } from '../components/SearchForm.tsx'
import { isTargetLanguageCode, type TargetLanguageCode } from '../domain/languages.ts'
import { normalizeWord } from '../lookup/text.ts'
import type { LookupErrorKind, LookupProgress } from '../lookup/types.ts'
import { useLookup } from '../lookup/useLookup.ts'
import { tabPath, wordFromParam, wordPath, type TabName } from '../navigation/paths.ts'
import { useOpenPage } from '../navigation/useOpenPage.ts'
import { findSaved, useVocabularyStore } from '../store/vocabulary.ts'

const ERROR_MESSAGES = {
  network: 'No internet connection. Check your connection and try again.',
  quota: 'The free translation service has reached its daily limit. Try again tomorrow.',
  service: "The translation service didn't answer properly. Try again in a moment.",
} as const satisfies Record<LookupErrorKind, string>

/** Everything about one word. Any other word on it opens a page of its own. */
export function WordPage({ tab }: { tab: TabName }) {
  const params = useParams()
  const preferredLanguage = useVocabularyStore((store) => store.language)
  const setLanguage = useVocabularyStore((store) => store.setLanguage)
  const dictionary = useVocabularyStore((store) => store.dictionary)
  const addToDictionary = useVocabularyStore((store) => store.addToDictionary)
  const removeFromDictionary = useVocabularyStore((store) => store.removeFromDictionary)
  const router = useIonRouter()
  const openPage = useOpenPage()

  const word = wordFromParam(params.word)
  const language = isTargetLanguageCode(params.language) ? params.language : preferredLanguage

  const content = useRef<HTMLIonContentElement>(null)
  const wasSubmitted = useRef(false)
  const [query, setQuery] = useState(word)
  /** Picked while another word is being typed, so it is meant for that word. */
  const [nextLanguage, setNextLanguage] = useState<TargetLanguageCode | null>(null)
  // The form led on to another page; going back shows this page's word again.
  useIonViewDidLeave(() => {
    if (!wasSubmitted.current) return
    wasSubmitted.current = false
    setQuery(word)
    setNextLanguage(null)
  }, [word])

  const { state, lookup, isRunning } = useLookup()
  useEffect(() => void lookup(word, language), [lookup, word, language])

  // Ionic can show this page again for a word that is opened anew, or after a visit to another tab.
  useIonViewWillEnter(() => {
    const isOpenedAnew = router.routeInfo.routeDirection === 'forward'
    if (isOpenedAnew) {
      void content.current?.scrollToTop()
      setQuery(word)
      setNextLanguage(null)
    }
    if (!isRunning() && (isOpenedAnew || state.status === 'error')) void lookup(word, language)
  }, [router.routeInfo, word, language, state.status])

  const isBusy =
    state.status === 'loading' ||
    (state.status === 'success' &&
      (state.result.description.status === 'loading' || state.result.example.status === 'loading'))

  function open(next: string, nextIn: TargetLanguageCode) {
    if (next !== word) openPage(wordPath(tab, nextIn, next))
    else if (nextIn !== language) openPage(wordPath(tab, nextIn, word), 'none', 'replace')
    else void lookup(word, language)
  }

  function changeLanguage(next: TargetLanguageCode) {
    if (next === (nextLanguage ?? language)) return
    setLanguage(next)
    const typed = normalizeWord(query)
    const isForThisPage = typed === '' || typed === word
    setNextLanguage(isForThisPage || next === language ? null : next)
    if (isForThisPage && next !== language) open(word, next)
  }

  function isInDictionary(result: LookupProgress) {
    return findSaved(dictionary, result.word, result.language) !== undefined
  }

  function toggleDictionary(result: LookupProgress) {
    if (isInDictionary(result)) removeFromDictionary(result.word, result.language)
    else addToDictionary(result)
  }

  return (
    <IonPage>
      <IonHeader className="ion-no-border">
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref={tabPath(tab)} text="" />
          </IonButtons>
          <IonTitle>Translation</IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent ref={content}>
        <main className="home">
          <Cloth word={normalizeWord(query) || 'latvio'} size="line" isWeaving={isBusy} />

          <div className="column">
            <SearchForm
              query={query}
              language={nextLanguage ?? language}
              isTranslating={state.status === 'loading'}
              onQueryChange={setQuery}
              onLanguageChange={changeLanguage}
              onSubmit={(typed) => {
                wasSubmitted.current = typed !== word
                open(typed, nextLanguage ?? language)
              }}
            />

            <div aria-live="polite">
              {state.status === 'success' && (
                <Result
                  result={state.result}
                  isInDictionary={isInDictionary(state.result)}
                  onToggleDictionary={() => toggleDictionary(state.result)}
                  onWord={(next) => open(normalizeWord(next), language)}
                  onRetry={() => void lookup(word, language)}
                />
              )}

              {state.status === 'error' && (
                <section className="failure">
                  <Icon name="alert" />
                  <div>
                    <p>{ERROR_MESSAGES[state.kind]}</p>
                    <IonButton
                      className="text-button"
                      fill="clear"
                      onClick={() => void lookup(word, language)}
                    >
                      Try again
                    </IonButton>
                  </div>
                </section>
              )}
            </div>
          </div>
        </main>
      </IonContent>
    </IonPage>
  )
}
