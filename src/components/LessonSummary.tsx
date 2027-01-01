import { IonButton } from '@ionic/react'
import { useEffect, useRef } from 'react'
import type { Lesson } from '../lessons/course.ts'
import type { LookupResult } from '../lookup/types.ts'
import { keyOf } from '../store/vocabulary.ts'
import { countOf } from './wording.ts'
import { WordRow } from './WordRow.tsx'

type LessonSummaryProps = {
  /** The words of the lesson, as they are kept in the dictionary. */
  words: LookupResult[]
  /** How many of them were answered wrong at least once. */
  missedCount: number
  /** The lesson that follows, unless this was the last one. */
  next: Lesson | undefined
  onNext: (lesson: Lesson) => void
  onDone: () => void
  onSelect: (word: LookupResult) => void
}

function describeResult(missedCount: number): string {
  if (missedCount === 0) return 'Every answer was right the first time.'
  return `${countOf(missedCount, 'word')} took more than one try.`
}

export function LessonSummary({ words, missedCount, next, onNext, onDone, onSelect }: LessonSummaryProps) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => heading.current?.focus({ preventScroll: true }), [])

  return (
    <section className="session-summary" aria-labelledby="lesson-summary-title">
      <h1 id="lesson-summary-title" ref={heading} tabIndex={-1}>
        Lesson finished
      </h1>
      <p>
        {describeResult(missedCount)} The words are in your dictionary now and come back as
        flashcards in Practice.
      </p>

      {next && (
        <IonButton expand="block" onClick={() => onNext(next)}>
          Next: {next.title}
        </IonButton>
      )}
      <IonButton expand="block" fill={next ? 'clear' : 'solid'} onClick={onDone}>
        Back to the path
      </IonButton>

      <h2>Words of this lesson</h2>
      <ul className="word-list">
        {words.map((word) => (
          <li key={keyOf(word)}>
            <WordRow entry={word} onSelect={onSelect} />
          </li>
        ))}
      </ul>
    </section>
  )
}
