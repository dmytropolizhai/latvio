# Lessons

Code: `src/lessons`, with `LessonPath`, `LessonStep` and `LessonSummary` in
`src/components` and `HomePage` and `LessonPage` in `src/pages`. Home is a path of
lessons. A lesson teaches a few Latvian words, asks for them, and then hands them
to the dictionary, where they are flashcards like any other word.

| File | Job |
| --- | --- |
| `course.ts` | The course itself: parts, lessons, words and their translations |
| `run.ts` | A lesson under way: pure functions |

## The course

`COURSE` is a list of parts, each with its lessons, in the order they are learned.
A word is written once, with its translation into every target language. The app
ships with it: a lesson needs no connection and no word service.

The translations were written with the course. They come from no service and no
speaker of these languages has checked them yet, so read a change to them as
carefully as a change to code.

What `course.test.ts` holds the course to:

- **An id is for good.** The store keeps the ids of finished lessons
  ([storage.md](storage.md)). A changed id makes the lesson unfinished again, and a
  reused one makes a new lesson look finished. To drop a lesson, remove it; its id
  stays in the store and does no harm.
- **Latvian is written as `normalizeWord` leaves it**: lower case, no
  punctuation. The word becomes a dictionary entry and part of a path, and has to
  be the same word a lookup would find.
- **Every word has every language**, and a word is taught in one lesson only.
- **No two words of a lesson share a translation in any language.** The other
  words of the lesson are the wrong answers of a question, so a shared translation
  would be a second right answer. Greetings are where this bites: Polish, French
  and Italian greet the morning and the day with the same words.

## A lesson under way

`startRun` lays out the steps: three new words are shown (`learn`), then their
meanings are asked for, then the next three, and at the end every word is asked
for the other way round, from the translation to Latvian.

- A question offers the word and up to three others of the same lesson. The run
  holds words and not text, so the language can change in the middle of a lesson.
- `choose` keeps the first answer. `advance` goes on, and puts a question that was
  answered wrong at the end of the queue, until it is answered right.
- `turn` is the React `key` of the step, as in a practice session.

The run is `useState` in `LessonPage` and nothing of it is saved: a lesson that is
left starts over. Ionic can bring the old page back when the lesson is opened
again, so the page starts a new run when it is entered going forward.

"Continue" stays in one place from step to step. The page ignores a second tap
within `DOUBLE_TAP_MS`, or a double tap would skip a word nobody has read.

## Finishing

With the last step, `finishLesson` in the store does three things at once:

- notes the day the lesson was first finished,
- adds the words to the dictionary in the current language, unless they are there
  already, so that practice asks for them in the order of the lesson,
- counts the answers as activity, so a lesson keeps the days in a row going.

A lesson can be taken again. That adds words that were removed since, or the same
words in another language, and leaves the day as it was.

The words carry the course's translation and no description or example. Those
count as not fetched, so the word's page asks for them when it is opened, and
`lookupWord` keeps the translation it was given.

## The path

`LessonPath` draws every lesson as a stop: finished, the one to take now
(`nextLesson`: the first that isn't finished), or still ahead. Nothing is locked.
Someone who knows the greetings can start further on.

The stops sway from side to side by `SWAY`, and a thread joins two stops of a
part. The row height is in `LessonPath.tsx` and in `lessons.css`; change both.
Home scrolls the stop to take into view when it is out of sight, once per lesson.

## Add a lesson

Add it to a part in `course.ts` with a new id, a title and about six words. Run the
tests: they say which translation is missing or shared. Nothing else needs to
change.
