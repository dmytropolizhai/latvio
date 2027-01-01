import { useEffect, useRef } from 'react'
import type { TargetLanguageCode } from '../domain/languages.ts'
import type { LessonWord } from '../lessons/course.ts'
import type { Step } from '../lessons/run.ts'
import { Icon } from './Icon.tsx'
import { SpeakButton } from './SpeakButton.tsx'

type LessonStepProps = {
  step: Step
  language: TargetLanguageCode
  /** The answer given to a question, if there is one yet. */
  picked: LessonWord | null
  onChoose: (option: LessonWord) => void
}

/** A new word, or a question about one. Mount it anew for every step. The page says whether an answer was right. */
export function LessonStep({ step, language, picked, onChoose }: LessonStepProps) {
  const heading = useRef<HTMLHeadingElement>(null)
  // The button that led here is gone or means something else now.
  useEffect(() => heading.current?.focus({ preventScroll: true }), [])

  const { word } = step
  const latvian = { text: word.lv, lang: 'lv' }
  const meaning = { text: word[language], lang: language }

  if (step.kind === 'learn') {
    return (
      <article className="flashcard">
        <p className="flashcard-task">New word</p>
        <h1 ref={heading} tabIndex={-1} lang="lv">
          {latvian.text}
        </h1>
        <p className="flashcard-answer" lang={meaning.lang}>
          {meaning.text}
        </p>
        <SpeakButton text={word.lv} what="word" />
      </article>
    )
  }

  const asksMeaning = step.ask === 'meaning'
  const asked = asksMeaning ? latvian : meaning
  return (
    <section className="question">
      <p className="flashcard-task">
        {asksMeaning ? 'What does it mean?' : 'How do you say it in Latvian?'}
      </p>
      <h1 ref={heading} tabIndex={-1} lang={asked.lang}>
        {asked.text}
      </h1>
      {/* Only a word that is on screen: the answer to the other question would be read out. */}
      {asksMeaning && <SpeakButton text={word.lv} what="word" />}
      <ul className="choices">
        {step.options.map((option) => {
          const isRight = picked !== null && option === word
          const isWrong = picked === option && option !== word
          return (
            <li key={option.lv}>
              <button
                type="button"
                className={`choice${isRight ? ' is-right' : ''}${isWrong ? ' is-wrong' : ''}`}
                lang={asksMeaning ? language : 'lv'}
                aria-disabled={picked !== null}
                onClick={() => onChoose(option)}
              >
                {asksMeaning ? option[language] : option.lv}
                {isRight && <span className="visually-hidden"> (the right answer)</span>}
                {isWrong && <span className="visually-hidden"> (your answer)</span>}
                {(isRight || isWrong) && <Icon name={isRight ? 'check' : 'close'} />}
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
