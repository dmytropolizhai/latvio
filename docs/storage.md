# What is saved on the device

Code: `src/store`. One Zustand store, `useVocabularyStore`, is written to
`localStorage` under the key `latvio`. **For the user this is the only copy of
their dictionary.** There is no account and no server to restore it from, so a
change here must never lose a word.

## What is in it

| Field | Content |
| --- | --- |
| `language` | the target language, Ukrainian at first |
| `history` | recent words, newest first, at most 50 |
| `dictionary` | the words the user kept, newest first, without a limit |
| `reviews` | how well each word is remembered, by `keyOf` |
| `activity` | how many cards and lesson questions were answered on each day |
| `direction` | which side of a card comes first |
| `lessons` | the day each lesson was first finished, by the lesson's id |
| `descriptionFormat` | written with the rest, but not part of the state; see below |

A word counts once per language: `keyOf` gives `uk:iet`, and "iet" in English is
another entry with its own review. `history` and `dictionary` hold full copies of
a word, so that either can be cleared without the other.

`reviews` stays when a word leaves the dictionary. Adding it again continues
where it was.

## Changing it

| Action | Use |
| --- | --- |
| `remember` | A word was translated: puts it on top of the recent words |
| `complete` | More of it has arrived: updates it wherever it is, without moving it |
| `addToDictionary`, `removeFromDictionary` | The button on the word page, and swiping |
| `restoreToDictionary`, `restoreHistory` | Undo |
| `recordAnswer` | A card was answered; `null` counts the card but leaves the schedule |
| `finishLesson` | A lesson was finished: notes it, keeps its words, counts its answers ([lessons.md](lessons.md#finishing)) |

All of them go through `mergeLookups` ([lookup.md](lookup.md#merging)) where a word
may already be known. Undo does too: what was removed missed anything that arrived
in the meantime.

## Reading it back

`merge` in the `persist` options runs at every start and treats what it reads as
untrusted. Entries without a word, a translation or a known language are dropped;
damaged reviews, days and lessons are dropped one by one; garbled translations are
repaired. One bad entry never costs the others. The id of a lesson that is no
longer in the course is kept: it does no harm, and the lesson may come back.

## Changing the format

- **A new field**: add it to the state, to `partialize` and to `merge`, with a
  value for when it is missing. Without `partialize` it isn't saved, without
  `merge` it isn't checked.
- **Better or more complete descriptions** (for example after a fix in
  `tezaurs.ts`): raise `DESCRIPTION_FORMAT`. Saved descriptions are then partial:
  they can still be read offline and are fetched again when the word is opened.
  Without this, old mistakes stay for good, because a complete word is never asked
  for again.
- **Don't raise `version`** without a `migrate` function. Zustand throws the saved
  state away when the versions differ and it can't migrate.

Add a test to `vocabulary.test.ts` that starts from the old data.

## When the storage is full

`safeStorage` catches the failed write, so that it doesn't break what the user is
doing. The app goes on from memory, and `NoticeToast` says that new words will be
lost.
