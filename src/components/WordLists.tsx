import { IonButton, IonLabel, IonSegment, IonSegmentButton } from '@ionic/react'
import { useState } from 'react'
import type { LookupResult } from '../lookup/types.ts'

type WordListsProps = {
  history: LookupResult[]
  dictionary: LookupResult[]
  onSelect: (entry: LookupResult) => void
  onClearHistory: () => void
}

type List = 'history' | 'dictionary'

/** The recent words and the words kept in the dictionary, one list at a time. */
export function WordLists({ history, dictionary, onSelect, onClearHistory }: WordListsProps) {
  const [list, setList] = useState<List>('history')
  if (history.length === 0 && dictionary.length === 0) return null

  const entries = list === 'history' ? history : dictionary
  return (
    <section className="word-lists" aria-label="Your words">
      <IonSegment
        value={list}
        onIonChange={(event) =>
          setList(event.detail.value === 'dictionary' ? 'dictionary' : 'history')
        }
      >
        <IonSegmentButton value="history">
          <IonLabel>Recent words</IonLabel>
        </IonSegmentButton>
        <IonSegmentButton value="dictionary">
          <IonLabel>My dictionary</IonLabel>
        </IonSegmentButton>
      </IonSegment>

      {entries.length === 0 && (
        <p className="hint">
          {list === 'history'
            ? 'The words you look up appear here.'
            : 'Tap “Add to dictionary” under a translation to keep the word here.'}
        </p>
      )}
      <ul>
        {entries.map((entry) => (
          <li key={`${entry.language}:${entry.word}`}>
            <button type="button" onClick={() => onSelect(entry)}>
              <span className="word" lang="lv">
                {entry.word}
              </span>
              <span lang={entry.language}>{entry.translation}</span>
              <span className="word-language">{entry.language.toUpperCase()}</span>
            </button>
          </li>
        ))}
      </ul>
      {list === 'history' && history.length > 0 && (
        <IonButton className="text-button" fill="clear" onClick={onClearHistory}>
          Clear recent words
        </IonButton>
      )}
    </section>
  )
}
