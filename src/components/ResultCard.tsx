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

function Loading({ label }: { label: string }) {
  return (
    <div aria-busy="true" aria-label={label}>
      <IonSkeletonText animated style={{ width: '80%' }} />
      <IonSkeletonText animated style={{ width: '60%' }} />
    </div>
  )
}

function LoadFailed({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <>
      <IonNote>The {what} couldn't be loaded.</IonNote>
      <div>
        <IonButton fill="clear" size="small" onClick={onRetry}>
          Try again
        </IonButton>
      </div>
    </>
  )
}

function DescriptionSection({ result, onRetry }: ResultCardProps) {
  const outcome = result.description

  if (outcome.status === 'loading') return <Loading label="Loading the description" />
  if (outcome.status === 'none') return <IonNote>No Latvian description found.</IonNote>
  if (outcome.status === 'failed') return <LoadFailed what="description" onRetry={onRetry} />

  const { headword, senses } = outcome.description
  return (
    <>
      {headword.toLocaleLowerCase('lv') !== result.word && (
        <IonText color="dark">
          <p>
            <strong lang="lv">{headword}</strong>
          </p>
        </IonText>
      )}
      <ol lang="lv" className="ion-no-margin ion-margin-bottom">
        {senses.map((sense, index) => (
          <li key={index}>
            {sense.label && <IonNote>({sense.label}) </IonNote>}
            {sense.gloss}
          </li>
        ))}
      </ol>
      <IonNote>Description from Tēzaurs.lv (CC BY-SA 4.0)</IonNote>
    </>
  )
}

function ExampleSection({ result, onRetry }: ResultCardProps) {
  const outcome = result.example

  if (outcome.status === 'loading') return <Loading label="Loading an example sentence" />
  if (outcome.status === 'none') {
    return <IonNote>No example sentence found for this word.</IonNote>
  }
  if (outcome.status === 'failed') {
    return <LoadFailed what="example sentence" onRetry={onRetry} />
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
        <DescriptionSection result={result} onRetry={onRetry} />
        <div className="ion-margin-top">
          <ExampleSection result={result} onRetry={onRetry} />
        </div>
      </IonCardContent>
    </IonCard>
  )
}
