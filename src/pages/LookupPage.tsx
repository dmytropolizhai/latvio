import {
  IonContent,
  IonHeader,
  IonPage,
  IonTitle,
  IonToolbar,
  useIonViewDidLeave,
} from '@ionic/react'
import { useRef, useState } from 'react'
import { Cloth } from '../cloth/Cloth.tsx'
import { RecentWords } from '../components/RecentWords.tsx'
import { SearchForm } from '../components/SearchForm.tsx'
import type { TargetLanguageCode } from '../domain/languages.ts'
import { normalizeWord } from '../lookup/text.ts'
import { wordPath } from '../navigation/paths.ts'
import { useOpenPage } from '../navigation/useOpenPage.ts'
import { useVocabularyStore } from '../store/vocabulary.ts'

/** Look up a word, or go back to one that was looked up before. */
export function LookupPage() {
  const language = useVocabularyStore((store) => store.language)
  const setLanguage = useVocabularyStore((store) => store.setLanguage)
  const hasRecentWords = useVocabularyStore((store) => store.history.length > 0)
  const openPage = useOpenPage()

  const [query, setQuery] = useState('')
  const wasSubmitted = useRef(false)
  // A looked-up word is done with; one still being typed is kept.
  useIonViewDidLeave(() => {
    if (wasSubmitted.current) setQuery('')
    wasSubmitted.current = false
  })

  function open(word: string, wordLanguage: TargetLanguageCode) {
    openPage(wordPath('lookup', wordLanguage, word))
  }

  return (
    <IonPage>
      <IonHeader className="ion-no-border">
        <IonToolbar>
          <IonTitle role="heading" aria-level={1}>
            Look up
          </IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent>
        <main className="home">
          <Cloth
            word={normalizeWord(query) || 'latvio'}
            size={hasRecentWords ? 'line' : 'tall'}
            isWeaving={false}
          />

          <div className="column">
            <SearchForm
              query={query}
              language={language}
              isTranslating={false}
              onQueryChange={setQuery}
              onLanguageChange={setLanguage}
              onSubmit={(word) => {
                wasSubmitted.current = true
                open(word, language)
              }}
            />

            {hasRecentWords ? (
              <RecentWords onSelect={(entry) => open(entry.word, entry.language)} />
            ) : (
              <p className="hint">
                Type a Latvian word to see its translation, meaning and an example sentence.
              </p>
            )}
          </div>
        </main>
      </IonContent>
    </IonPage>
  )
}
