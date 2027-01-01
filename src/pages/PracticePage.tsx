import {
  IonButton,
  IonButtons,
  IonContent,
  IonFooter,
  IonHeader,
  IonPage,
  IonTitle,
  IonToolbar,
  useIonRouter,
} from '@ionic/react'
import { useEffect, useRef } from 'react'
import { Cloth } from '../cloth/Cloth.tsx'
import { hasSeveralLanguages } from '../components/dictionaryView.ts'
import { Flashcard } from '../components/Flashcard.tsx'
import { GradeButtons } from '../components/GradeButtons.tsx'
import { PracticeStart } from '../components/PracticeStart.tsx'
import { SessionSummary } from '../components/SessionSummary.tsx'
import { WeekChart } from '../components/WeekChart.tsx'
import { tabPath, wordPath } from '../navigation/paths.ts'
import { PRIORITY, useBackButton } from '../navigation/useBackButton.ts'
import { useOpenPage } from '../navigation/useOpenPage.ts'
import { useDeck } from '../practice/deck.ts'
import { shuffle, useSession } from '../practice/session.ts'
import { keyOf, useVocabularyStore } from '../store/vocabulary.ts'

/** Flashcards of the words in the dictionary. */
export function PracticePage() {
  const dictionary = useVocabularyStore((store) => store.dictionary)
  const reviews = useVocabularyStore((store) => store.reviews)
  const activity = useVocabularyStore((store) => store.activity)
  const { session, start, reveal, answer, drop, end } = useSession()
  const deck = useDeck()
  const router = useIonRouter()
  const openPage = useOpenPage()
  const content = useRef<HTMLIonContentElement>(null)

  useBackButton(
    PRIORITY.page,
    session !== null && router.routeInfo.pathname === tabPath('practice'),
    end,
  )

  const card = session?.queue[0]

  // A word can be removed in another tab while the session waits here.
  useEffect(() => {
    const keys = new Set(dictionary.map(keyOf))
    drop((key) => !keys.has(key))
  }, [dictionary, drop])

  // Extra practice doesn't count for the schedule, so it gives way to words that are due.
  const isOutdated = Boolean(session?.isExtra && card && deck.due.length > 0)
  useEffect(() => {
    if (isOutdated) end()
  }, [isOutdated, end])

  const turn = session?.turn
  useEffect(() => void content.current?.scrollToTop(), [turn])

  const entry = card && dictionary.find((word) => keyOf(word) === card.key)
  const isAnswerWoven = card?.front === 'latvian' || session?.isRevealed
  const total = session ? session.done.length + session.queue.length : 0

  return (
    <IonPage>
      <IonHeader className="ion-no-border">
        <IonToolbar>
          <IonTitle>Practice</IonTitle>
          {card && (
            <IonButtons slot="end">
              <IonButton onClick={end}>End</IonButton>
            </IonButtons>
          )}
        </IonToolbar>
      </IonHeader>

      <IonContent ref={content}>
        <main className="home">
          <Cloth
            word={entry && isAnswerWoven ? entry.word : 'latvio'}
            size={session ? 'line' : 'medium'}
            isWeaving={false}
          />
          <div className="column practice">
            {!session && (
              <PracticeStart
                deck={deck}
                onStart={() => start(deck.due)}
                onExtra={() => start(shuffle(dictionary), { isExtra: true })}
                onLearn={() => openPage(tabPath('home'), 'none')}
                onLookUp={() => openPage(tabPath('lookup'), 'none')}
              />
            )}
            {!session && dictionary.length > 0 && (
              <WeekChart activity={activity} today={deck.today} />
            )}

            {session && card && entry && (
              <>
                <div
                  className="session-progress"
                  role="progressbar"
                  aria-label="Cards answered"
                  aria-valuemin={0}
                  aria-valuemax={total}
                  aria-valuenow={session.done.length}
                >
                  {Array.from({ length: total }, (_, index) => (
                    <span
                      key={index}
                      className={index < session.done.length ? 'is-filled' : undefined}
                    />
                  ))}
                </div>
                <Flashcard
                  key={session.turn}
                  entry={entry}
                  isLanguageNamed={hasSeveralLanguages(dictionary)}
                  front={card.front}
                  isRevealed={session.isRevealed}
                  onReveal={reveal}
                />
              </>
            )}

            {session && !card && (
              <SessionSummary
                session={session}
                missed={dictionary.filter((word) => session.missed.includes(keyOf(word)))}
                dueCount={deck.due.length}
                onMore={() => start(deck.due)}
                onDone={end}
                onSelect={(word) => openPage(wordPath('practice', word.language, word.word))}
              />
            )}
          </div>
        </main>
      </IonContent>

      {session && card && entry && (
        <IonFooter className="ion-no-border session-footer">
          <div className="column">
            {session.isRevealed ? (
              <GradeButtons
                review={reviews[card.key]}
                today={deck.today}
                isExtra={session.isExtra}
                onGrade={answer}
              />
            ) : (
              <IonButton expand="block" onClick={reveal}>
                Show answer
              </IonButton>
            )}
          </div>
        </IonFooter>
      )}
    </IonPage>
  )
}
