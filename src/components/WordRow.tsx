import type { ReactNode } from 'react'
import type { LookupResult } from '../lookup/types.ts'

type WordRowProps = {
  entry: LookupResult
  onSelect: (entry: LookupResult) => void
  /** Shown at the end of the row. */
  children?: ReactNode
}

/** A saved word with its translation; opens the word. */
export function WordRow({ entry, onSelect, children }: WordRowProps) {
  return (
    <button type="button" className="word-row" onClick={() => onSelect(entry)}>
      <span className="word" lang="lv">
        {entry.word}
      </span>
      <span lang={entry.language}>{entry.translation}</span>
      <span className="word-end">{children}</span>
    </button>
  )
}
