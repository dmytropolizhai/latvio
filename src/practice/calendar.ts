/** A calendar day in the user's time zone, as "2027-01-31": sorts and compares as text. */
export type Day = string

export function toDay(date: Date): Day {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

/** Noon, so that a change to or from summer time never moves the date. */
export function toDate(day: Day): Date {
  return new Date(`${day}T12:00:00`)
}

export function isDay(value: unknown): value is Day {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(toDate(value).getTime())
  )
}

export function addDays(day: Day, count: number): Day {
  const date = toDate(day)
  date.setDate(date.getDate() + count)
  return toDay(date)
}

export function daysBetween(from: Day, to: Day): number {
  return Math.round((toDate(to).getTime() - toDate(from).getTime()) / 86_400_000)
}

/** The seven days ending with `today`, oldest first. */
export function lastWeek(today: Day): Day[] {
  return Array.from({ length: 7 }, (_, index) => addDays(today, index - 6))
}
