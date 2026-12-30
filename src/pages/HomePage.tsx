import {
  IonButton,
  IonCard,
  IonCardContent,
  IonContent,
  IonHeader,
  IonPage,
  IonProgressBar,
  IonSearchbar,
  IonText,
  IonTitle,
  IonToolbar,
} from '@ionic/react'
import { useRef, useState } from 'react'
import { HistoryList } from '../components/HistoryList.tsx'
import { LanguageSelect } from '../components/LanguageSelect.tsx'
import { ResultCard } from '../components/ResultCard.tsx'
import { UpdateCard } from '../components/UpdateCard.tsx'
import type { TargetLanguageCode } from '../domain/languages.ts'
import type { LookupErrorKind, LookupResult } from '../lookup/types.ts'
import { useLookup } from '../lookup/useLookup.ts'
import { useVocabularyStore } from '../store/vocabulary.ts'

const ERROR_MESSAGES = {
  network: 'No internet connection. Check your connection and try again.',
  quota: 'The free translation service has reached its daily limit. Try again tomorrow.',
  service: "The translation service didn't answer properly. Try again in a moment.",
} as const satisfies Record<LookupErrorKind, string>

export function HomePage() {
  const language = useVocabularyStore((store) => store.language)
  const history = useVocabularyStore((store) => store.history)
  const setLanguage = useVocabularyStore((store) => store.setLanguage)
  const clearHistory = useVocabularyStore((store) => store.clearHistory)

  const [query, setQuery] = useState('')
  const { state, lookup } = useLookup()
  const searchbar = useRef<HTMLIonSearchbarElement>(null)
  const isBusy =
    state.status === 'loading' ||
    (state.status === 'success' && state.result.example.status === 'loading')

  async function submit() {
    const input = await searchbar.current?.getInputElement()
    input?.blur()
    void lookup(query, language)
  }

  function changeLanguage(next: TargetLanguageCode) {
    setLanguage(next)
    if (state.status !== 'idle') void lookup(state.word, next)
  }

  function showFromHistory(entry: LookupResult) {
    setQuery(entry.word)
    setLanguage(entry.language)
    void lookup(entry.word, entry.language)
  }

  return (
    <IonPage>
      <IonHeader>
        <IonToolbar>
          <IonTitle>Latvio</IonTitle>
        </IonToolbar>
        <IonToolbar>
          {/* A form, so the keyboard's search key submits on every platform. */}
          <form
            onSubmit={(event) => {
              event.preventDefault()
              void submit()
            }}
          >
            <IonSearchbar
              ref={searchbar}
              value={query}
              placeholder="Latvian word"
              lang="lv"
              enterkeyhint="search"
              autocapitalize="off"
              autocorrect={false}
              spellcheck={false}
              onIonInput={(event) => setQuery(event.detail.value ?? '')}
            />
          </form>
          {isBusy && <IonProgressBar type="indeterminate" />}
        </IonToolbar>
      </IonHeader>

      <IonContent>
        <UpdateCard />
        <LanguageSelect value={language} onChange={changeLanguage} />

        <div className="ion-padding-horizontal">
          <IonButton
            expand="block"
            disabled={query.trim() === '' || state.status === 'loading'}
            onClick={() => void submit()}
          >
            Translate
          </IonButton>
        </div>

        {state.status === 'idle' && history.length === 0 && (
          <IonText color="medium">
            <p className="ion-padding ion-text-center">
              Type a Latvian word to see its translation and an example sentence.
            </p>
          </IonText>
        )}

        {state.status === 'success' && (
          <ResultCard
            result={state.result}
            onRetry={() => void lookup(state.word, state.result.language)}
          />
        )}

        {state.status === 'error' && (
          <IonCard>
            <IonCardContent>
              <IonText color="danger">
                <p>{ERROR_MESSAGES[state.kind]}</p>
              </IonText>
              <IonButton fill="clear" size="small" onClick={() => void lookup(state.word, language)}>
                Try again
              </IonButton>
            </IonCardContent>
          </IonCard>
        )}

        <HistoryList entries={history} onSelect={showFromHistory} onClear={clearHistory} />
      </IonContent>
    </IonPage>
  )
}
