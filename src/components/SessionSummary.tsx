import { IonButton } from '@ionic/react'
import type { LookupResult } from '../lookup/types.ts'
import { SESSION_SIZE, type Session } from '../practice/session.ts'
import { keyOf } from '../store/vocabulary.ts'
import { countOf } from './wording.ts'
import { WordRow } from './WordRow.tsx'

type SessionSummaryProps = {
  session: Session
  missed: LookupResult[]
  /** Words still to practise today. */
  dueCount: number
  onMore: () => void
  onDone: () => void
  onSelect: (entry: LookupResult) => void
}

export function SessionSummary({
  session,
  missed,
  dueCount,
  onMore,
  onDone,
  onSelect,
}: SessionSummaryProps) {
  const total = session.done.length
  const right = total - missed.length

  return (
    <section className="session-summary" aria-labelledby="summary-title">
      <h1 id="summary-title">{countOf(total, 'word')} practiced</h1>
      <p>
        {missed.length === 0
          ? 'You knew every one of them the first time.'
          : `You knew ${right} of them the first time.`}
      </p>

      {dueCount > 0 && (
        <IonButton expand="block" onClick={onMore}>
          Next {countOf(Math.min(dueCount, SESSION_SIZE), 'card')}
        </IonButton>
      )}
      <IonButton expand="block" fill={dueCount > 0 ? 'clear' : 'solid'} onClick={onDone}>
        Done
      </IonButton>

      {missed.length > 0 && (
        <>
          <h2>Worth another look</h2>
          <ul className="word-list">
            {missed.map((entry) => (
              <li key={keyOf(entry)}>
                <WordRow entry={entry} onSelect={onSelect} />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
