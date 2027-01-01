import { IonButton, IonLabel, IonSegment, IonSegmentButton } from '@ionic/react'
import { daysBetween } from '../practice/calendar.ts'
import type { useDeck } from '../practice/deck.ts'
import { SESSION_SIZE } from '../practice/session.ts'
import { useVocabularyStore, type PracticeDirection } from '../store/vocabulary.ts'
import { countOf, inDays } from './wording.ts'

const DIRECTIONS = [
  { value: 'latvian', label: 'Latvian' },
  { value: 'translation', label: 'Translation' },
  { value: 'mixed', label: 'Mixed' },
] as const satisfies readonly { value: PracticeDirection; label: string }[]

type PracticeStartProps = {
  deck: ReturnType<typeof useDeck>
  onStart: () => void
  onExtra: () => void
  onLearn: () => void
  onLookUp: () => void
}

export function PracticeStart({ deck, onStart, onExtra, onLearn, onLookUp }: PracticeStartProps) {
  const direction = useVocabularyStore((store) => store.direction)
  const setDirection = useVocabularyStore((store) => store.setDirection)
  const { due, stages, next, today } = deck

  if (stages.new + stages.learning + stages.known === 0) {
    return (
      <section className="empty">
        <h1>Your words become flashcards</h1>
        <p>
          Finish a lesson, or look up a word and tap “Add to dictionary”. Latvio then asks you for
          each word just before you would forget it.
        </p>
        <IonButton onClick={onLearn}>Start a lesson</IonButton>
        <IonButton fill="clear" onClick={onLookUp}>
          Look up a word
        </IonButton>
      </section>
    )
  }

  const size = Math.min(due.length, SESSION_SIZE)
  return (
    <section className="practice-start">
      <h1>{due.length > 0 ? `${countOf(due.length, 'word')} to practice` : 'All done for today'}</h1>
      <p>
        {due.length > 0
          ? 'Think of the answer, turn the card, then say how well you knew it.'
          : next &&
            `${countOf(next.count, 'word')} ${next.count === 1 ? 'comes' : 'come'} up ${inDays(daysBetween(today, next.day))}.`}
      </p>

      <h2 id="direction-title">Show first</h2>
      <IonSegment
        scrollable
        value={direction}
        aria-labelledby="direction-title"
        onIonChange={(event) => {
          const chosen = DIRECTIONS.find(({ value }) => value === event.detail.value)
          if (chosen) setDirection(chosen.value)
        }}
      >
        {DIRECTIONS.map(({ value, label }) => (
          <IonSegmentButton key={value} value={value}>
            <IonLabel>{label}</IonLabel>
          </IonSegmentButton>
        ))}
      </IonSegment>

      {due.length > 0 ? (
        <IonButton expand="block" onClick={onStart}>
          Start with {countOf(size, 'card')}
        </IonButton>
      ) : (
        <>
          <IonButton expand="block" fill="outline" onClick={onExtra}>
            Practice anyway
          </IonButton>
          <p className="note">Extra practice doesn't change when your words come up next.</p>
        </>
      )}
    </section>
  )
}
