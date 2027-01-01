import { splitAtWord } from '../lookup/text.ts'
import type { Example } from '../lookup/types.ts'

/** The sentence with the looked-up word marked in it. */
export function ExampleSentence({ example }: { example: Example }) {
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
