import {
  IonContent,
  IonHeader,
  IonPage,
  IonTitle,
  IonToolbar,
  useIonViewDidEnter,
} from '@ionic/react'
import { useRef } from 'react'
import { Cloth } from '../cloth/Cloth.tsx'
import { LanguageSelect } from '../components/LanguageSelect.tsx'
import { LessonPath } from '../components/LessonPath.tsx'
import { TodayPanel } from '../components/TodayPanel.tsx'
import { UpdateCard } from '../components/UpdateCard.tsx'
import { LESSONS, nextLesson } from '../lessons/course.ts'
import { lessonPath, tabPath } from '../navigation/paths.ts'
import { useOpenPage } from '../navigation/useOpenPage.ts'
import { useDeck } from '../practice/deck.ts'
import { streakOf } from '../practice/schedule.ts'
import { useSession } from '../practice/session.ts'
import { useVocabularyStore } from '../store/vocabulary.ts'

/** The path of lessons, and how learning is going. */
export function HomePage() {
  const language = useVocabularyStore((store) => store.language)
  const setLanguage = useVocabularyStore((store) => store.setLanguage)
  const finished = useVocabularyStore((store) => store.lessons)
  const activity = useVocabularyStore((store) => store.activity)
  const session = useSession((state) => state.session)
  const startSession = useSession((state) => state.start)
  const resumeSession = useSession((state) => state.resume)
  const deck = useDeck()
  const openPage = useOpenPage()

  const next = nextLesson(finished)
  const content = useRef<HTMLIonContentElement>(null)
  const nextStop = useRef<HTMLButtonElement>(null)
  const shownNext = useRef<string | undefined>(undefined)
  // Brings the lesson to take into view. Once per lesson, so that coming back from
  // a word leaves the page where it was, and not for the first: the page starts at its top.
  useIonViewDidEnter(() => {
    if (shownNext.current === next?.id || next === LESSONS[0]) return
    shownNext.current = next?.id
    const stop = nextStop.current?.getBoundingClientRect()
    const view = content.current?.getBoundingClientRect()
    if (stop && view && (stop.top < view.top || stop.bottom > view.bottom)) {
      nextStop.current?.scrollIntoView({ block: 'center' })
    }
  }, [next?.id])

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
  const { stages } = deck
  const wordCount = stages.new + stages.learning + stages.known
  const finishedCount = LESSONS.filter((lesson) => Object.hasOwn(finished, lesson.id)).length

  return (
    <IonPage>
      <IonHeader className="ion-no-border">
        <IonToolbar>
          <IonTitle role="heading" aria-level={1}>
            Latvio
          </IonTitle>
          <LanguageSelect value={language} onChange={setLanguage} isInToolbar />
        </IonToolbar>
      </IonHeader>

      <IonContent ref={content}>
        <main className="home">
          <UpdateCard />
          <Cloth word="latvio" size="line" isWeaving={false} />

          <div className="column learn">
            {finishedCount === 0 && (
              <section className="intro">
                <h2>Learn Latvian a few words at a time</h2>
                <p>
                  A lesson shows you six words and asks for them. After that they come back as
                  flashcards, just before you would forget them.
                </p>
              </section>
            )}
            {(finishedCount > 0 || wordCount > 0) && (
              <dl className="figures">
                <div>
                  <dt>Lessons</dt>
                  <dd>
                    {finishedCount} <small>of {LESSONS.length}</small>
                  </dd>
                </div>
                <div>
                  <dt>Words</dt>
                  <dd>{wordCount}</dd>
                </div>
                <div>
                  <dt>Days in a row</dt>
                  <dd>{streakOf(activity, deck.today)}</dd>
                </div>
              </dl>
            )}
            <TodayPanel deck={deck} isUnderWay={isUnderWay} onPractice={practice} />
            <LessonPath
              finished={finished}
              next={next}
              nextStop={nextStop}
              onOpen={(lesson) => openPage(lessonPath(lesson.id))}
            />
          </div>
        </main>
      </IonContent>
    </IonPage>
  )
}
