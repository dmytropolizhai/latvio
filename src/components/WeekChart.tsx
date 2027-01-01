import { lastWeek, toDate, type Day } from '../practice/calendar.ts'
import { countOf } from './wording.ts'

const ROWS = 8
const STITCH_PX = 9
const ACROSS = [0, 1, 2]

const shortName = new Intl.DateTimeFormat('en', { weekday: 'narrow' })
const longName = new Intl.DateTimeFormat('en', { weekday: 'long' })

/** One row of stitches per answer, or per several once a day has more than `ROWS`. */
function rowsFor(count: number, busiest: number): number {
  if (count === 0) return 0
  return Math.max(1, Math.round((count / Math.max(ROWS, busiest)) * ROWS))
}

type WeekChartProps = { activity: Record<Day, number>; today: Day }

/** The answers given on each of the last seven days, as columns of stitches. */
export function WeekChart({ activity, today }: WeekChartProps) {
  const days = lastWeek(today).map((day) => ({ day, count: activity[day] ?? 0 }))
  const busiest = Math.max(...days.map(({ count }) => count))
  const total = days.reduce((sum, { count }) => sum + count, 0)

  return (
    <section className="week" aria-labelledby="week-title">
      <h2 id="week-title">
        Last 7 days <small>{countOf(total, 'answer')}</small>
      </h2>
      <ol>
        {days.map(({ day, count }) => {
          const woven = rowsFor(count, busiest)
          // An empty day keeps its lowest row, unwoven.
          const height = Math.max(1, woven)
          return (
            <li key={day} className={day === today ? 'is-today' : undefined}>
              <span className="visually-hidden">
                {day === today ? 'Today' : longName.format(toDate(day))}: {countOf(count, 'answer')}
              </span>
              <span className="week-count" aria-hidden="true">
                {count > 0 && count}
              </span>
              <svg
                viewBox={`0 0 ${ACROSS.length} ${height}`}
                style={{ height: `${height * STITCH_PX}px` }}
                aria-hidden="true"
              >
                {Array.from({ length: height }, (_, row) =>
                  ACROSS.map((column) => (
                    <rect
                      key={`${row}-${column}`}
                      className={woven === 0 ? 'unwoven' : undefined}
                      x={column + 0.06}
                      y={row + 0.1}
                      width="0.88"
                      height="0.8"
                      rx="0.22"
                    />
                  )),
                )}
              </svg>
              <span className="week-day" aria-hidden="true">
                {shortName.format(toDate(day))}
              </span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
