import { IonButton } from '@ionic/react'
import type { LookupResult } from '../lookup/types.ts'

type HistoryListProps = {
  entries: LookupResult[]
  onSelect: (entry: LookupResult) => void
  onClear: () => void
}

export function HistoryList({ entries, onSelect, onClear }: HistoryListProps) {
  if (entries.length === 0) return null

  return (
    <section className="history" aria-labelledby="history-title">
      <header>
        <h2 id="history-title">Recent words</h2>
        <IonButton className="text-button" fill="clear" onClick={onClear}>
          Clear
        </IonButton>
      </header>
      <ul>
        {entries.map((entry) => (
          <li key={`${entry.language}:${entry.word}`}>
            <button type="button" onClick={() => onSelect(entry)}>
              <span className="history-word" lang="lv">
                {entry.word}
              </span>
              <span lang={entry.language}>{entry.translation}</span>
              <span className="history-language">{entry.language.toUpperCase()}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
