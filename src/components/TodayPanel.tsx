import { IonButton } from '@ionic/react'
import { daysBetween } from '../practice/calendar.ts'
import type { useDeck } from '../practice/deck.ts'
import { countOf, inDays } from './wording.ts'

type TodayPanelProps = {
  deck: ReturnType<typeof useDeck>
  /** A practice that was left halfway. */
  isUnderWay: boolean
  onPractice: () => void
}

/** What there is to do today, and the way into it. */
export function TodayPanel({ deck, isUnderWay, onPractice }: TodayPanelProps) {
  const { due, stages, next, today } = deck
  const total = stages.new + stages.learning + stages.known

  if (total === 0) {
    return (
      <section className="today" aria-labelledby="today-title">
        <h2 id="today-title">Nothing to practice yet</h2>
        <p>Tap “Add to dictionary” under a translation, and the word becomes a flashcard.</p>
      </section>
    )
  }

  if (due.length === 0 && !isUnderWay) {
    return (
      <section className="today" aria-labelledby="today-title">
        <h2 id="today-title">All done for today</h2>
        {next && (
          <p>
            {countOf(next.count, 'word')} {next.count === 1 ? 'comes' : 'come'} up{' '}
            {inDays(daysBetween(today, next.day))}.
          </p>
        )}
      </section>
    )
  }

  const fresh = stages.new
  const parts = [
    due.length > fresh && `${due.length - fresh} to repeat`,
    fresh > 0 && `${fresh} new`,
  ].filter((part) => part !== false)
  return (
    <section className="today today-due" aria-labelledby="today-title">
      <div>
        <h2 id="today-title">
          {isUnderWay ? 'Practice under way' : `${countOf(due.length, 'word')} to practice`}
        </h2>
        <p>{isUnderWay ? 'Pick up where you left off.' : parts.join(', ')}</p>
      </div>
      <IonButton onClick={onPractice}>{isUnderWay ? 'Continue' : 'Start'}</IonButton>
    </section>
  )
}
