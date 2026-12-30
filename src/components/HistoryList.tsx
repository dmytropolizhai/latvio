import { IonButton, IonItem, IonLabel, IonList, IonListHeader, IonNote } from '@ionic/react'
import type { LookupResult } from '../lookup/types.ts'

type HistoryListProps = {
  entries: LookupResult[]
  onSelect: (entry: LookupResult) => void
  onClear: () => void
}

export function HistoryList({ entries, onSelect, onClear }: HistoryListProps) {
  if (entries.length === 0) return null

  return (
    <IonList>
      <IonListHeader>
        <IonLabel>Recent words</IonLabel>
        <IonButton onClick={onClear}>Clear</IonButton>
      </IonListHeader>
      {entries.map((entry) => (
        <IonItem
          key={`${entry.language}:${entry.word}`}
          button
          detail={false}
          onClick={() => onSelect(entry)}
        >
          <IonLabel>
            <h2 lang="lv">{entry.word}</h2>
            <p lang={entry.language}>{entry.translation}</p>
          </IonLabel>
          <IonNote slot="end">{entry.language.toUpperCase()}</IonNote>
        </IonItem>
      ))}
    </IonList>
  )
}
