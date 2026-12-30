import { IonButton, IonSkeletonText } from '@ionic/react'
import { splitAtWord } from '../lookup/text.ts'
import type { Example, ExampleSource, LookupProgress } from '../lookup/types.ts'
import { ConjugationTable } from './ConjugationTable.tsx'
import { LatvianText, WordLinks } from './LatvianText.tsx'
import { SpeakButton } from './SpeakButton.tsx'

const SOURCE_CREDIT = {
  tatoeba: 'Tatoeba (CC BY 2.0 FR)',
  wiktionary: 'Wiktionary (CC BY-SA 4.0)',
} as const satisfies Record<ExampleSource, string>

type SectionProps = {
  result: LookupProgress
  onRetry: () => void
}

type ResultProps = SectionProps & {
  isInDictionary: boolean
  onToggleDictionary: () => void
  /** Looks up another Latvian word shown in this result. */
  onWord: (word: string) => void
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

function DescriptionSection({
  result,
  onRetry,
  onWord,
}: SectionProps & Pick<ResultProps, 'onWord'>) {
  const outcome = result.description

  if (outcome.status === 'loading') return <Loading label="Loading the description" />
  if (outcome.status === 'failed') return <LoadFailed what="description" onRetry={onRetry} />
  if (outcome.status === 'none') {
    return (
      <>
        <p className="note">No Latvian description found.</p>
        <WordLinks title="Did you mean" words={outcome.suggestions} onWord={onWord} />
      </>
    )
  }

  const { headword, senses, similar, otherBases } = outcome.description
  return (
    <>
      {headword.toLocaleLowerCase('lv') !== result.word && (
        <p className="headword" lang="lv">
          <LatvianText text={headword} onWord={onWord} />
        </p>
      )}
      <ol className="senses" lang="lv">
        {senses.map((sense, index) => (
          <li key={index}>
            {sense.label && <span className="sense-label">({sense.label}) </span>}
            <LatvianText text={sense.gloss} onWord={onWord} />
          </li>
        ))}
      </ol>
      <WordLinks title="Similar words" words={similar} onWord={onWord} />
      <WordLinks title="Also a form of" words={otherBases} onWord={onWord} />
      <p className="note">
        Tap any underlined word to translate it. Description from Tēzaurs.lv (CC BY-SA 4.0)
      </p>
    </>
  )
}

function ExampleSection({ result, onRetry }: SectionProps) {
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
      <SpeakButton key={example.text} text={example.text} />
      <p className="note">
        Example from {SOURCE_CREDIT[example.source]}
        {example.machineTranslated ? ', machine-translated' : ''}
      </p>
    </>
  )
}

export function Result({
  result,
  isInDictionary,
  onRetry,
  onToggleDictionary,
  onWord,
}: ResultProps) {
  const { description } = result
  const conjugation = description.status === 'found' ? description.description.conjugation : null
  const key = `${result.language}:${result.word}`

  return (
    <section className="result" aria-label="Translation">
      {/* Keyed by word, so a new answer is revealed and later details are not. */}
      <div key={key} className="answer">
        <p lang="lv">{result.word}</p>
        <h1 lang={result.language}>{result.translation}</h1>
      </div>
      <IonButton
        className="text-button"
        fill="clear"
        aria-pressed={isInDictionary}
        onClick={onToggleDictionary}
      >
        <svg
          slot="start"
          className={isInDictionary ? 'icon icon-filled' : 'icon'}
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M6.500 4h11v16L12 16l-5.500 4z" />
        </svg>
        {isInDictionary ? 'In my dictionary' : 'Add to dictionary'}
      </IonButton>
      <div className="detail">
        <DescriptionSection result={result} onRetry={onRetry} onWord={onWord} />
      </div>
      <div className="detail">
        <ExampleSection result={result} onRetry={onRetry} />
      </div>
      {conjugation && (
        <div className="detail">
          <ConjugationTable key={key} conjugation={conjugation} word={result.word} />
        </div>
      )}
    </section>
  )
}
