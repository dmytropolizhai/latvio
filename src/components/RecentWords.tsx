import { IonButton } from '@ionic/react'
import { useState } from 'react'
import type { LookupResult } from '../lookup/types.ts'
import { keyOf, useVocabularyStore } from '../store/vocabulary.ts'
import { hasSeveralLanguages } from './dictionaryView.ts'
import { showNotice } from './notice.ts'
import { WordRow } from './WordRow.tsx'

const FIRST_SHOWN = 5

export function RecentWords({ onSelect }: { onSelect: (entry: LookupResult) => void }) {
  const history = useVocabularyStore((store) => store.history)
  const clearHistory = useVocabularyStore((store) => store.clearHistory)
  const restoreHistory = useVocabularyStore((store) => store.restoreHistory)
  const [isExpanded, setIsExpanded] = useState(false)
  if (history.length === 0) return null

  function clear() {
    const cleared = clearHistory()
    setIsExpanded(false)
    showNotice('Recent words cleared', () => restoreHistory(cleared))
  }

  const isLanguageNamed = hasSeveralLanguages(history)
  const canExpand = !isExpanded && history.length > FIRST_SHOWN
  return (
    <section className="recent" aria-labelledby="recent-title">
      <h2 id="recent-title">Recent words</h2>
      <ul className="word-list">
        {(canExpand ? history.slice(0, FIRST_SHOWN) : history).map((entry) => (
          <li key={keyOf(entry)}>
            <WordRow entry={entry} onSelect={onSelect}>
              {isLanguageNamed && entry.language.toUpperCase()}
            </WordRow>
          </li>
        ))}
      </ul>
      <div className="recent-actions">
        {canExpand && (
          <IonButton className="text-button" fill="clear" onClick={() => setIsExpanded(true)}>
            Show all {history.length}
          </IonButton>
        )}
        <IonButton className="text-button" fill="clear" onClick={clear}>
          Clear
        </IonButton>
      </div>
    </section>
  )
}
