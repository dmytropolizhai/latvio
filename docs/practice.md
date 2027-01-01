# Practice

Code: `src/practice`. Every word in the dictionary is a flashcard, whether it was
looked up and added or came from a lesson ([lessons.md](lessons.md)).

| File | Job |
| --- | --- |
| `calendar.ts` | Days as text, such as `2027-01-31` |
| `schedule.ts` | The spaced repetition itself: pure functions |
| `deck.ts` | What is due today, out of dictionary and reviews |
| `session.ts` | The practice under way |
| `useToday.ts` | Today's date, kept right past midnight |

## Days

The schedule counts in whole days of the user's own time zone. A `Day` is a
string, so days compare and sort as text. `toDate` uses noon, so a change to
summer time never moves a date. Use these helpers and not `Date` arithmetic.

`useToday` sets a timer for midnight and also looks again when the app comes back
to the front, because timers stand still while a phone sleeps.

## Schedule

A small version of SM-2. A `Review` holds the `interval` in days, the `ease` the
interval grows by, and the day the word is `due`. A word that was never practiced
has none.

| Answer | First time | Later | After a mistake | Ease |
| --- | --- | --- | --- | --- |
| Forgot | asked again in this session | the same | the same | −0.2, at least 1.3, and only from an interval above 0 |
| Knew it | 1 day | 1 → 3 → interval × ease | 1 day | stays |
| Easy | 4 days | × ease × 1.3 | 2 days | +0.15, at most 3, but not right after a mistake |

Ease starts at 2.5 and no interval is longer than a year. Easy is always at least
a day longer than Knew it, except at that limit.

`stageOf` turns this into what the user sees: **new** (no review), **learning**,
and **known** from an interval of 21 days. `strengthOf` gives the 0 to 4 stitches
in the dictionary.

`streakOf` counts days in a row with an answer, to a card or in a lesson. Today
only counts once it has one, so a streak isn't shown as broken in the morning.

## What is due

`summarizeDeck` puts words seen before first, longest overdue at the top, then new
words in the order they were added. `useDeck` is what the pages and the badge on
the Practice tab read.

## A session

`useSession` takes the first 20 due words and shuffles them. It lives in memory
only: each answer is stored right away by `recordAnswer`, so closing the app loses
the rest of the round and no answer.

- A forgotten card goes to the end of the queue and comes back until it is known.
- `missed` remembers those cards for the summary.
- `turn` grows with every answer. It is the React `key` of the card, so a card that
  comes straight back starts with its question again.
- A word removed from the dictionary in another tab is taken out by `drop`.
- **Extra practice** (`isExtra`) is for when nothing is due. It counts as activity
  but leaves the schedule alone. It ends by itself once words are due, because
  their answers would be lost otherwise.

### Double taps

"Show answer" and the grades are in the same place. Without protection, the second
tap of a double tap would answer a card nobody has read. `reveal` and `answer`
ignore taps within 350 ms (`DOUBLE_TAP_MS`) of the last change, kept in
`changedAt`. Anything new that puts a card on screen must set it; `resume` exists
for that.
