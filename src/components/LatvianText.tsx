import { splitWords } from '../lookup/text.ts'

type OnWord = (word: string) => void

function WordLink({ word, onWord }: { word: string; onWord: OnWord }) {
  return (
    <button type="button" className="word-link" onClick={() => onWord(word)}>
      {word}
    </button>
  )
}

/** Latvian text in which every word can be tapped to look it up. */
export function LatvianText({ text, onWord }: { text: string; onWord: OnWord }) {
  // Lines may only break at spaces: next to a button they could break before a comma too.
  return text.split(/(\s+)/).map((chunk, index) => (
    <span key={index} className={chunk.trim() ? 'unbroken' : undefined}>
      {splitWords(chunk).map((part, partIndex) =>
        part.isWord ? (
          <WordLink key={partIndex} word={part.text} onWord={onWord} />
        ) : (
          part.text
        ),
      )}
    </span>
  ))
}

type WordLinksProps = { title: string; words: string[]; onWord: OnWord }

/** A titled row of words to look up; nothing at all when there are none. */
export function WordLinks({ title, words, onWord }: WordLinksProps) {
  if (words.length === 0) return null
  return (
    <div className="word-links">
      <h2>{title}</h2>
      <ul lang="lv">
        {words.map((word) => (
          <li key={word}>
            <WordLink word={word} onWord={onWord} />
          </li>
        ))}
      </ul>
    </div>
  )
}
