import { describe, expect, it } from 'vitest'
import { addDays, daysBetween, isDay, lastWeek, toDay } from './calendar.ts'
import { grade, isDue, stageOf, streakOf, strengthOf, type Review } from './schedule.ts'

const TODAY = '2027-01-01'

describe('calendar', () => {
  it('counts across months, years and the change to summer time', () => {
    expect(addDays(TODAY, -1)).toBe('2026-12-31')
    expect(addDays('2027-03-27', 2)).toBe('2027-03-29')
    expect(daysBetween('2027-03-27', '2027-03-29')).toBe(2)
    expect(lastWeek(TODAY)).toHaveLength(7)
    expect(lastWeek(TODAY)[0]).toBe('2026-12-26')
  })

  it("uses the user's own date", () => {
    expect(toDay(new Date(2027, 0, 1, 0, 5))).toBe(TODAY)
    expect(toDay(new Date(2027, 0, 1, 23, 55))).toBe(TODAY)
  })

  it('tells dates from other text', () => {
    expect(isDay(TODAY)).toBe(true)
    expect(isDay('2027-13-01')).toBe(false)
    expect(isDay('tomorrow')).toBe(false)
    expect(isDay(undefined)).toBe(false)
  })
})

describe('grade', () => {
  it('spaces out a word that is remembered', () => {
    const intervals: number[] = []
    let review: Review | undefined
    for (let i = 0; i < 5; i++) {
      review = grade(review, 'good', review?.due ?? TODAY)
      intervals.push(review.interval)
    }
    expect(intervals).toEqual([1, 3, 8, 20, 50])
  })

  it('always puts an easy word further away than a known one', () => {
    for (const interval of [0, 1, 2, 3, 10, 100]) {
      const review = { interval, ease: 1.3, due: TODAY }
      expect(grade(review, 'easy', TODAY).interval).toBeGreaterThan(
        grade(review, 'good', TODAY).interval,
      )
    }
  })

  it('brings a forgotten word back today and makes it harder once', () => {
    const forgotten = grade({ interval: 20, ease: 2.5, due: TODAY }, 'again', TODAY)
    expect(forgotten).toEqual({ interval: 0, ease: 2.3, due: TODAY })
    expect(grade(forgotten, 'again', TODAY).ease).toBe(2.3)
    expect(grade(forgotten, 'good', TODAY).due).toBe('2027-01-02')
  })

  it('takes small steps with a forgotten word, however easy it is a minute later', () => {
    expect(grade(undefined, 'easy', TODAY).interval).toBe(4)
    const forgotten = grade({ interval: 60, ease: 2.5, due: TODAY }, 'again', TODAY)
    expect(grade(forgotten, 'easy', TODAY)).toEqual({ interval: 2, ease: 2.3, due: '2027-01-03' })
  })

  it('never waits longer than a year', () => {
    const review = { interval: 300, ease: 3, due: TODAY }
    expect(grade(review, 'good', TODAY).interval).toBe(365)
    expect(grade(review, 'easy', TODAY).interval).toBe(365)
  })
})

describe('stages', () => {
  const after = (interval: number): Review => ({ interval, ease: 2.5, due: TODAY })

  it('go from new to known', () => {
    expect(stageOf(undefined)).toBe('new')
    expect(stageOf(after(0))).toBe('learning')
    expect(stageOf(after(20))).toBe('learning')
    expect(stageOf(after(21))).toBe('known')
    expect([undefined, after(0), after(3), after(7), after(21)].map(strengthOf)).toEqual([
      0, 1, 2, 3, 4,
    ])
  })

  it('makes new and overdue words due', () => {
    expect(isDue(undefined, TODAY)).toBe(true)
    expect(isDue(after(1), TODAY)).toBe(true)
    expect(isDue({ ...after(1), due: '2027-01-02' }, TODAY)).toBe(false)
  })
})

describe('streakOf', () => {
  it('is not broken by a day that is not over yet', () => {
    const activity = { '2026-12-30': 3, '2026-12-31': 1 }
    expect(streakOf(activity, TODAY)).toBe(2)
    expect(streakOf({ ...activity, [TODAY]: 5 }, TODAY)).toBe(3)
  })

  it('starts over after a day without practice', () => {
    expect(streakOf({ '2026-12-30': 3 }, TODAY)).toBe(0)
    expect(streakOf({}, TODAY)).toBe(0)
  })
})
