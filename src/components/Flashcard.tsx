import { useEffect, useRef } from 'react'
import { getLanguage } from '../domain/languages.ts'
import type { LookupResult } from '../lookup/types.ts'
import type { Card } from '../practice/session.ts'
import { creditFor } from './credits.ts'
import { ExampleSentence } from './ExampleSentence.tsx'
import { SpeakButton } from './SpeakButton.tsx'

type FlashcardProps = {
  entry: LookupResult
  front: Card['front']
  /** Needed when words are kept in several languages: the answer depends on it. */
  isLanguageNamed: boolean
  isRevealed: boolean
  onReveal: () => void
}

/** What helps to remember the word: a sentence, or what it means if there is none. */
function Context({ entry }: { entry: LookupResult }) {
  const { example, description } = entry
  if (example.status === 'found') {
    return (
      <div className="detail">
        <p className="example-text" lang="lv">
          <ExampleSentence example={example.example} />
        </p>
        <p lang={entry.language}>{example.example.translation}</p>
        <p className="note">{creditFor(example.example)}</p>
      </div>
    )
  }
  if (description.status === 'found') {
    return (
      <div className="detail">
        <p lang="lv">{description.description.senses[0]?.gloss}</p>
        <p className="note">Description from Tēzaurs.lv (CC BY-SA 4.0)</p>
      </div>
    )
  }
  return null
}

/** One question and its answer. Mount it anew for every card. */
export function Flashcard({
  entry,
  front,
  isLanguageNamed,
  isRevealed,
  onReveal,
}: FlashcardProps) {
  const question = useRef<HTMLHeadingElement>(null)
  const answer = useRef<HTMLParagraphElement>(null)

  // The button that led here is gone, so the focus moves to what it brought up.
  useEffect(() => {
    const target = isRevealed ? answer.current : question.current
    target?.focus({ preventScroll: true })
  }, [isRevealed])

  const latvian = { text: entry.word, lang: 'lv' }
  const translation = { text: entry.translation, lang: entry.language }
  const isLatvianFirst = front === 'latvian'
  const [first, second] = isLatvianFirst ? [latvian, translation] : [translation, latvian]

  return (
    // Tapping the card is a shortcut for the button below it, which everyone can reach.
    <article className="flashcard" onClick={isRevealed ? undefined : onReveal}>
      <p className="flashcard-task">
        {isLatvianFirst ? 'What does it mean?' : 'How do you say it in Latvian?'}
        {isLatvianFirst && isLanguageNamed && (
          <>
            {' '}
            <span lang={entry.language}>({getLanguage(entry.language).name})</span>
          </>
        )}
      </p>
      <h1 ref={question} tabIndex={-1} lang={first.lang}>
        {first.text}
      </h1>
      {isRevealed && (
        <p ref={answer} tabIndex={-1} className="flashcard-answer" lang={second.lang}>
          {second.text}
        </p>
      )}
      {(isLatvianFirst || isRevealed) && (
        <div onClick={(event) => event.stopPropagation()}>
          <SpeakButton text={entry.word} what="word" />
        </div>
      )}
      {isRevealed && <Context entry={entry} />}
    </article>
  )
}
