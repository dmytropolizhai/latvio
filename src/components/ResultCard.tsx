import {
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardSubtitle,
  IonCardTitle,
  IonNote,
  IonSkeletonText,
  IonText,
} from '@ionic/react'
import { splitAtWord } from '../lookup/text.ts'
import type { Example, ExampleSource, LookupProgress } from '../lookup/types.ts'

const SOURCE_CREDIT = {
  tatoeba: 'Tatoeba (CC BY 2.0 FR)',
  wiktionary: 'Wiktionary (CC BY-SA 4.0)',
} as const satisfies Record<ExampleSource, string>

type ResultCardProps = {
  result: LookupProgress
  onRetry: () => void
}

function ExampleSentence({ example }: { example: Example }) {
  const parts = splitAtWord(example.text, example.highlight)
  if (!parts) return <>{example.text}</>
  return (
    <>
      {parts.before}
      <IonText color="primary">
        <strong>{parts.match}</strong>
      </IonText>
      {parts.after}
    </>
  )
}

function ExampleSection({ result, onRetry }: ResultCardProps) {
  const outcome = result.example

  if (outcome.status === 'loading') {
    return (
      <div aria-busy="true" aria-label="Loading an example sentence">
        <IonSkeletonText animated style={{ width: '80%' }} />
        <IonSkeletonText animated style={{ width: '60%' }} />
      </div>
    )
  }

  if (outcome.status === 'none') {
    return <IonNote>No example sentence found for this word.</IonNote>
  }

  if (outcome.status === 'failed') {
    return (
      <>
        <IonNote>The example sentence couldn't be loaded.</IonNote>
        <div>
          <IonButton fill="clear" size="small" onClick={onRetry}>
            Try again
          </IonButton>
        </div>
      </>
    )
  }

  const { example } = outcome
  return (
    <>
      <IonText color="dark">
        <h2 lang="lv">
          <ExampleSentence example={example} />
        </h2>
      </IonText>
      <p lang={result.language}>{example.translation}</p>
      <IonNote>
        Example from {SOURCE_CREDIT[example.source]}
        {example.machineTranslated ? ', machine-translated' : ''}
      </IonNote>
    </>
  )
}

export function ResultCard({ result, onRetry }: ResultCardProps) {
  return (
    <IonCard>
      <IonCardHeader>
        <IonCardSubtitle lang="lv">{result.word}</IonCardSubtitle>
        <IonCardTitle lang={result.language}>{result.translation}</IonCardTitle>
      </IonCardHeader>
      <IonCardContent>
        <ExampleSection result={result} onRetry={onRetry} />
      </IonCardContent>
    </IonCard>
  )
}
