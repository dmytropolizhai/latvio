import { stageOf, strengthOf, type Review } from '../practice/schedule.ts'
import { STAGE_NAMES } from './wording.ts'

const STEPS = [1, 2, 3, 4]

/** Four stitches, filled in as a word is remembered for longer; gold when it is known. */
export function Strength({ review }: { review: Review | undefined }) {
  const stage = stageOf(review)
  const strength = strengthOf(review)
  return (
    <span className={`strength strength-${stage}`}>
      <span className="visually-hidden">{STAGE_NAMES[stage]}</span>
      {STEPS.map((step) => (
        <span key={step} className={step <= strength ? 'is-filled' : undefined} />
      ))}
    </span>
  )
}
