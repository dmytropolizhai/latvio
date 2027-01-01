import { grade, type Grade, type Review } from '../practice/schedule.ts'
import { inDays } from './wording.ts'

const GRADES = [
  { value: 'again', label: 'Forgot' },
  { value: 'good', label: 'Knew it' },
  { value: 'easy', label: 'Easy' },
] as const satisfies readonly { value: Grade; label: string }[]

type GradeButtonsProps = {
  review: Review | undefined
  today: string
  /** Extra practice has no schedule, so there is nothing to tell apart "good" and "easy". */
  isExtra: boolean
  onGrade: (grade: Grade) => void
}

/** How well the answer was known, each with when the word would come up again. */
export function GradeButtons({ review, today, isExtra, onGrade }: GradeButtonsProps) {
  return (
    <div className="grades">
      {GRADES.filter(({ value }) => !isExtra || value !== 'easy').map(({ value, label }) => (
        <button
          key={value}
          type="button"
          className={`grade grade-${value}`}
          onClick={() => onGrade(value)}
        >
          {label}
          {value === 'again' ? (
            <small>this session</small>
          ) : (
            !isExtra && <small>{inDays(grade(review, value, today).interval)}</small>
          )}
        </button>
      ))}
    </div>
  )
}
