import type { CSSProperties, RefObject } from 'react'
import { COURSE, LESSONS, type Lesson } from '../lessons/course.ts'
import { Icon } from './Icon.tsx'
import { countOf } from './wording.ts'

/** How far each stop stands from the middle, in pixels: the path sways from side to side. */
const SWAY = [-56, 0, 56, 0]
/** The height of a stop, which the thread between two of them spans. Also in `lessons.css`. */
const STOP_HEIGHT = 92
/** Where the thread ends, measured from the middle of a stop: just outside its mark. */
const MARK_REACH = 37

function swayOf(lesson: Lesson): number {
  return SWAY[LESSONS.indexOf(lesson) % SWAY.length]!
}

/** The thread from one stop down to the next, as the ends of a line around the middle of the row. */
function threadBetween(from: number, to: number) {
  const length = Math.hypot(to - from, STOP_HEIGHT)
  const x = ((to - from) / length) * MARK_REACH
  const y = (STOP_HEIGHT / length) * MARK_REACH
  return { x1: from + x, y1: y, x2: to - x, y2: STOP_HEIGHT - y }
}

type LessonPathProps = {
  /** The lessons that are finished, by id. */
  finished: Record<string, unknown>
  /** The lesson to take now, if any is left. */
  next: Lesson | undefined
  /** Set to the stop of `next`, so that the page can bring it into view. */
  nextStop: RefObject<HTMLButtonElement | null>
  onOpen: (lesson: Lesson) => void
}

/** Every lesson of the course as a stop on a path. Any of them can be opened. */
export function LessonPath({ finished, next, nextStop, onOpen }: LessonPathProps) {
  const isFinished = (lesson: Lesson) => Object.hasOwn(finished, lesson.id)

  return (
    <div className="path">
      {COURSE.map((unit, unitIndex) => {
        const doneCount = unit.lessons.filter(isFinished).length
        return (
          <section key={unit.title} aria-labelledby={`unit-${unitIndex}`}>
            <h2 id={`unit-${unitIndex}`}>
              <small>Part {unitIndex + 1}</small> {unit.title}
            </h2>
            <p className="unit-count">
              {doneCount} of {countOf(unit.lessons.length, 'lesson')} finished
            </p>
            <ol>
              {unit.lessons.map((lesson, index) => {
                const previous = unit.lessons[index - 1]
                const isDone = isFinished(lesson)
                const isNext = lesson === next
                const sway = swayOf(lesson)
                return (
                  <li key={lesson.id} style={{ '--sway': `${sway}px` } as CSSProperties}>
                    {previous && (
                      // The thread from the stop before; gold once it has been walked.
                      <svg
                        className={isFinished(previous) && (isDone || isNext) ? 'thread is-walked' : 'thread'}
                        aria-hidden="true"
                      >
                        <line {...threadBetween(swayOf(previous), sway)} />
                      </svg>
                    )}
                    <button
                      ref={isNext ? nextStop : undefined}
                      type="button"
                      className={`stop${isDone ? ' is-done' : ''}${isNext ? ' is-next' : ''}${sway > 0 ? ' is-right' : ''}`}
                      onClick={() => onOpen(lesson)}
                    >
                      <span className="stop-mark" aria-hidden="true">
                        {isDone ? <Icon name="check" /> : LESSONS.indexOf(lesson) + 1}
                      </span>
                      <span className="stop-text">
                        <span className="visually-hidden">Lesson {LESSONS.indexOf(lesson) + 1}: </span>
                        {lesson.title}
                        <small>
                          {isDone ? 'Finished' : isNext ? 'Start here' : countOf(lesson.words.length, 'word')}
                        </small>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ol>
          </section>
        )
      })}
    </div>
  )
}
