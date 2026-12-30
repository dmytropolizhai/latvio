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

function Loading({ label }: { label: string }) {
  return (
    <div aria-busy="true" aria-label={label}>
      <IonSkeletonText animated style={{ width: '80%' }} />
      <IonSkeletonText animated style={{ width: '55%' }} />
    </div>
  )
}

function LoadFailed({ what, onRetry }: { what: string; onRetry: () => void }) {
  return (
    <>
      <p className="note">The {what} couldn't be loaded.</p>
      <IonButton className="text-button" fill="clear" onClick={onRetry}>
        Try again
      </IonButton>
    </>
  )
}

function DescriptionSection({ result, onRetry }: ResultProps) {
  const outcome = result.description

  if (outcome.status === 'loading') return <Loading label="Loading the description" />
  if (outcome.status === 'none') return <p className="note">No Latvian description found.</p>
  if (outcome.status === 'failed') return <LoadFailed what="description" onRetry={onRetry} />

  const { headword, senses } = outcome.description
  return (
    <>
      {headword.toLocaleLowerCase('lv') !== result.word && (
        <p className="headword" lang="lv">
          {headword}
        </p>
      )}
      <ol className="senses" lang="lv">
        {senses.map((sense, index) => (
          <li key={index}>
            {sense.label && <span className="sense-label">({sense.label}) </span>}
            {sense.gloss}
          </li>
        ))}
      </ol>
      <p className="note">Description from Tēzaurs.lv (CC BY-SA 4.0)</p>
    </>
  )
}

function ExampleSection({ result, onRetry }: ResultProps) {
  const outcome = result.example

  if (outcome.status === 'loading') return <Loading label="Loading an example sentence" />
  if (outcome.status === 'none') {
    return <p className="note">No example sentence found for this word.</p>
  }
  if (outcome.status === 'failed') {
    return <LoadFailed what="example sentence" onRetry={onRetry} />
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
      {/* Keyed by word, so a new answer is revealed and later details are not. */}
      <div key={`${result.language}:${result.word}`} className="answer">
        <p lang="lv">{result.word}</p>
        <h1 lang={result.language}>{result.translation}</h1>
      </div>
      <div className="detail">
        <DescriptionSection result={result} onRetry={onRetry} />
      </div>
      <div className="detail">
        <ExampleSection result={result} onRetry={onRetry} />
      </div>
    </section>
  )
}
