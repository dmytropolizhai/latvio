import { IonButton, IonSkeletonText } from '@ionic/react'
import { splitAtWord } from '../lookup/text.ts'
import type { Example, ExampleSource, LookupProgress } from '../lookup/types.ts'

const SOURCE_CREDIT = {
  tatoeba: 'Tatoeba (CC BY 2.0 FR)',
  wiktionary: 'Wiktionary (CC BY-SA 4.0)',
} as const satisfies Record<ExampleSource, string>

type ResultProps = {
  result: LookupProgress
  onRetry: () => void
}

function ExampleSentence({ example }: { example: Example }) {
  const parts = splitAtWord(example.text, example.highlight)
  if (!parts) return <>{example.text}</>
  return (
    <>
      {parts.before}
      <mark>{parts.match}</mark>
      {parts.after}
    </>
  )
}

function ExampleSection({ result, onRetry }: ResultProps) {
  const outcome = result.example

  if (outcome.status === 'loading') {
    return (
      <div aria-busy="true" aria-label="Loading an example sentence">
        <IonSkeletonText animated style={{ width: '80%' }} />
        <IonSkeletonText animated style={{ width: '55%' }} />
      </div>
    )
  }

  if (outcome.status === 'none') {
    return <p className="note">No example sentence found for this word.</p>
  }

  if (outcome.status === 'failed') {
    return (
      <>
        <p className="note">The example sentence couldn't be loaded.</p>
        <IonButton className="text-button" fill="clear" onClick={onRetry}>
          Try again
        </IonButton>
      </>
    )
  }

  const { example } = outcome
  return (
    <>
      <p className="example-text" lang="lv">
        <ExampleSentence example={example} />
      </p>
      <p lang={result.language}>{example.translation}</p>
      <p className="note">
        Example from {SOURCE_CREDIT[example.source]}
        {example.machineTranslated ? ', machine-translated' : ''}
      </p>
    </>
  )
}

export function Result({ result, onRetry }: ResultProps) {
  return (
    <section className="result" aria-label="Translation">
      {/* Keyed by word, so a new answer is revealed and a late example is not. */}
      <div key={`${result.language}:${result.word}`} className="answer">
        <p lang="lv">{result.word}</p>
        <h1 lang={result.language}>{result.translation}</h1>
      </div>
      <div className="example">
        <ExampleSection result={result} onRetry={onRetry} />
      </div>
    </section>
  )
}
