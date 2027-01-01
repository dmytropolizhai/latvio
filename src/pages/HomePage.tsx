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
import { TodayPanel } from '../components/TodayPanel.tsx'
import { UpdateCard } from '../components/UpdateCard.tsx'
import { WeekChart } from '../components/WeekChart.tsx'
import type { TargetLanguageCode } from '../domain/languages.ts'
import { normalizeWord } from '../lookup/text.ts'
import { tabPath, wordPath } from '../navigation/paths.ts'
import { useOpenPage } from '../navigation/useOpenPage.ts'
import { useDeck } from '../practice/deck.ts'
import { streakOf } from '../practice/schedule.ts'
import { useSession } from '../practice/session.ts'
import { useVocabularyStore } from '../store/vocabulary.ts'

/** Look up a word, and see how learning is going. */
export function HomePage() {
  const language = useVocabularyStore((store) => store.language)
  const setLanguage = useVocabularyStore((store) => store.setLanguage)
  const isFirstVisit = useVocabularyStore(
    ({ history, dictionary }) => history.length === 0 && dictionary.length === 0,
  )
  const activity = useVocabularyStore((store) => store.activity)
  const session = useSession((state) => state.session)
  const startSession = useSession((state) => state.start)
  const resumeSession = useSession((state) => state.resume)
  const deck = useDeck()
  const openPage = useOpenPage()

  const [query, setQuery] = useState('')
  const wasSubmitted = useRef(false)
  // A looked-up word is done with; one still being typed is kept.
  useIonViewDidLeave(() => {
    if (wasSubmitted.current) setQuery('')
    wasSubmitted.current = false
  })

  function open(word: string, wordLanguage: TargetLanguageCode) {
    openPage(wordPath('home', wordLanguage, word))
  }

  function practice() {
    if (isUnderWay) resumeSession()
    else startSession(deck.due)
    openPage(tabPath('practice'), 'none')
  }

  // Words that are due come before extra practice, which doesn't count for them.
  const isUnderWay =
    session !== null &&
    session.queue.length > 0 &&
    (!session.isExtra || deck.due.length === 0)
  const streak = streakOf(activity, deck.today)
  const { stages } = deck
  const wordCount = stages.new + stages.learning + stages.known

  return (
    <IonPage>
      <IonHeader className="ion-no-border">
        <IonToolbar>
          <IonTitle role="heading" aria-level={1}>
            Latvio
          </IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent>
        <main className="home">
          <UpdateCard />
          <Cloth
            word={normalizeWord(query) || 'latvio'}
            size={isFirstVisit ? 'tall' : 'line'}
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

            {isFirstVisit ? (
              <p className="hint">
                Type a Latvian word to see its translation, meaning and an example sentence.
              </p>
            ) : (
              <div className="overview">
                <div>
                  <TodayPanel deck={deck} isUnderWay={isUnderWay} onPractice={practice} />
                  {wordCount > 0 && (
                    <>
                      <dl className="figures">
                        <div>
                          <dt>In dictionary</dt>
                          <dd>{wordCount}</dd>
                        </div>
                        <div>
                          <dt>Known</dt>
                          <dd>{stages.known}</dd>
                        </div>
                        <div>
                          <dt>Days in a row</dt>
                          <dd>{streak}</dd>
                        </div>
                      </dl>
                      <WeekChart activity={activity} today={deck.today} />
                    </>
                  )}
                </div>
                <RecentWords onSelect={(entry) => open(entry.word, entry.language)} />
              </div>
            )}
          </div>
        </main>
      </IonContent>
    </IonPage>
  )
}
