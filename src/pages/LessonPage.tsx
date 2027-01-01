import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonFooter,
  IonHeader,
  IonPage,
  IonTitle,
  IonToolbar,
  useIonRouter,
  useIonViewWillEnter,
} from '@ionic/react'
import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Cloth } from '../cloth/Cloth.tsx'
import { LessonStep } from '../components/LessonStep.tsx'
import { LessonSummary } from '../components/LessonSummary.tsx'
import { entriesOf, findLesson, LESSONS, type Lesson } from '../lessons/course.ts'
import { advance, canAdvance, choose, isFinished, startRun } from '../lessons/run.ts'
import { lessonPath, tabPath, wordPath } from '../navigation/paths.ts'
import { useOpenPage } from '../navigation/useOpenPage.ts'
import { toDay } from '../practice/calendar.ts'
import { DOUBLE_TAP_MS } from '../practice/session.ts'
import { useVocabularyStore } from '../store/vocabulary.ts'

/** One lesson of the path: new words, questions about them, and what came of it. */
export function LessonPage() {
  const lesson = findLesson(useParams().lessonId)
  const router = useIonRouter()
  const [attempt, setAttempt] = useState(0)
  // Ionic can show this page again for a lesson that is opened anew: it starts over then.
  useIonViewWillEnter(() => {
    if (router.routeInfo.routeDirection === 'forward') setAttempt((count) => count + 1)
  }, [router.routeInfo])

  return (
    <IonPage>
      <IonHeader className="ion-no-border">
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref={tabPath('home')} text="" />
          </IonButtons>
          <IonTitle>{lesson?.title ?? 'Lesson'}</IonTitle>
        </IonToolbar>
      </IonHeader>

      {lesson ? (
        <LessonRun key={`${lesson.id}:${attempt}`} lesson={lesson} />
      ) : (
        <IonContent>
          <main className="column practice">
            <section className="empty">
              <h1>This lesson isn't part of the course</h1>
              <p>It may have been replaced. The path has all the lessons there are.</p>
            </section>
          </main>
        </IonContent>
      )}
    </IonPage>
  )
}

function LessonRun({ lesson }: { lesson: Lesson }) {
  const language = useVocabularyStore((store) => store.language)
  const finishLesson = useVocabularyStore((store) => store.finishLesson)
  const router = useIonRouter()
  const openPage = useOpenPage()
  const content = useRef<HTMLIonContentElement>(null)
  const [run, setRun] = useState(() => startRun(lesson))
  /** When the button last led on: its second tap would skip a word nobody has read. */
  const advancedAt = useRef(0)

  const { turn } = run
  useEffect(() => void content.current?.scrollToTop(), [turn])

  function next() {
    if (performance.now() - advancedAt.current < DOUBLE_TAP_MS) return
    const after = advance(run)
    if (after === run) return
    advancedAt.current = performance.now()
    if (isFinished(after)) {
      finishLesson(lesson.id, entriesOf(lesson, language), after.answerCount, toDay(new Date()))
    }
    setRun(after)
  }

  function leave() {
    if (router.canGoBack()) router.goBack()
    else router.push(tabPath('home'), 'back', 'replace')
  }

  const step = run.queue[0]
  // The figures of a word give it away, so it is woven once it is on screen.
  const isWordShown = step && (step.kind === 'learn' || step.ask === 'meaning' || run.picked)
  const total = run.doneCount + run.queue.length

  return (
    <>
      <IonContent ref={content}>
        <main className="home">
          <Cloth word={step && isWordShown ? step.word.lv : 'latvio'} size="line" isWeaving={false} />
          <div className="column practice lesson">
            {step ? (
              <>
                <div
                  className="session-progress"
                  role="progressbar"
                  aria-label="Steps of the lesson taken"
                  aria-valuemin={0}
                  aria-valuemax={total}
                  aria-valuenow={run.doneCount}
                >
                  {Array.from({ length: total }, (_, index) => (
                    <span key={index} className={index < run.doneCount ? 'is-filled' : undefined} />
                  ))}
                </div>
                <LessonStep
                  key={run.turn}
                  step={step}
                  language={language}
                  picked={run.picked}
                  onChoose={(option) => setRun((current) => choose(current, option))}
                />
              </>
            ) : (
              <LessonSummary
                words={entriesOf(lesson, language)}
                missedCount={run.missed.length}
                next={LESSONS[LESSONS.indexOf(lesson) + 1]}
                onNext={(following) => openPage(lessonPath(following.id), 'forward', 'replace')}
                onDone={leave}
                onSelect={(word) => openPage(wordPath('home', word.language, word.word))}
              />
            )}
          </div>
        </main>
      </IonContent>

      {step && (
        <IonFooter className="ion-no-border session-footer">
          <div className="column">
            {/* Here, so that it is in view however long the options are. */}
            <p className="verdict" role="status">
              {run.picked === step.word && 'Right.'}
              {run.picked && run.picked !== step.word && (
                <>
                  Not quite: <span lang="lv">{step.word.lv}</span> is{' '}
                  <span lang={language}>{step.word[language]}</span>.
                </>
              )}
            </p>
            <IonButton expand="block" disabled={!canAdvance(run)} onClick={next}>
              {step.kind === 'learn' || run.picked ? 'Continue' : 'Choose an answer'}
            </IonButton>
          </div>
        </IonFooter>
      )}
    </>
  )
}
