# Interface

Ionic in Material Design mode provides pages, header, tabs, scrolling, buttons,
segments, the select and toasts. The look is Latvio's own. Interface text is in
American English.

## Navigation

Four tabs, each with its own stack:

| Path | Page |
| --- | --- |
| `/home`, `/lookup`, `/dictionary`, `/practice` | the first page of a tab |
| `/home/lesson/<id>` | `LessonPage` |
| `/<tab>/word/<language>/<word>` | `WordPage`, inside the tab it was opened from |

Any other path leads to `/home`. Build paths with `tabPath`, `lessonPath` and
`wordPath`, and read the word with `wordFromParam`: Ionic's router passes it on
still encoded.

Open pages with `useOpenPage`, not with `router.push`. It ignores the second tap of
a double tap, which would leave a duplicate that takes an extra press of Back.

### Back on Android

`useAndroidBack` in `App.tsx`: from a word or a lesson to where it was opened, from
another tab to Home, and from Home out of the app. A page can go first with
`useBackButton` and `PRIORITY.page`; Practice uses that to end the session. Menus
and dialogs of Ionic close before either.

### Pages stay alive

**Ionic keeps a page mounted when another one covers it or the tab changes.** Most
surprises in this code come from that:

- Unmounting is not leaving. Stop or reset things in `useIonViewWillLeave` and
  `useIonViewDidLeave`.
- These hooks take a dependency list, and it is empty if you leave it out. List
  what the callback reads, or it sees old values.
- The same path opened again can bring back the old page with its old state.
  `WordPage` and `LessonPage` recognize that in `useIonViewWillEnter` by the
  direction `forward` and start afresh. A return from another tab keeps the text
  being typed, and the lesson where it was.
- Several pages can show the same word, so read shared facts from the store and not
  from a copy.

## Pages

- **Home** is the path of lessons ([lessons.md](lessons.md)): `LessonPath`, above
  it the figures and `TodayPanel` (the flashcards that are due), and the language of
  the translations in the header. Before the first lesson it says what a lesson is.
- **Lesson** shows `LessonStep` for a new word or a question, with the verdict and
  the button in the footer, and `LessonSummary` at the end.
- **Look up** has the search and `RecentWords`. Until there is a first word it is
  only the search.
- **Word** shows the translation, description, forms and example. Changing the
  language replaces the page, unless another word is being typed: then the choice is
  kept for that word.
- **Dictionary** lists what `viewDictionary` returns for the search, stage and
  order, 50 rows at a time.
- **Practice** shows `PracticeStart` with `WeekChart`, `Flashcard` with
  `GradeButtons`, or `SessionSummary`, depending on the session.

## Messages

- `showNotice(message, undo)` shows a toast with Undo above the tabs.
- `ErrorBoundary` catches errors while drawing and offers a restart. It uses no
  Ionic component, since Ionic may be what failed.

## Theme

`theme.css` has the tokens (color, spacing, radius) for light and dark, and the
Ionic variables that follow from them. `home.css` styles search, results and lists;
`learning.css` the figures, dictionary and flashcards; `lessons.css` the path and a
lesson. Use a token instead of a
value, and change both themes together.

Dark mode follows the system. Gold means "known"; on a plain page use
`--gold-on-page`, as the bright gold is too pale there.

Accessibility rules that the code keeps:

- a control is at least 44 px high, except words inside a sentence
- four answers and the button under them fit a short screen: below 700 px of
  height a lesson does without the cloth
- color never says something alone; `visually-hidden` text says it too
- Latvian text has `lang="lv"`, a translation the code of its language
- focus is visible, and moves to the new content when a card turns
- with `prefers-reduced-motion`, nothing travels or sways

## The cloth

`src/cloth` draws the belt at the top. It is decoration, hidden from screen readers.

- `pattern.ts` turns a word into stitches: one figure per letter, 16 stitches wide,
  with a gold center for letters with diacritics. Pure and tested.
- `loom.ts` draws it on a canvas, with the weaving and the fringe. Animation frames
  run only while something moves.
- `Cloth.tsx` is the component: `tall`, `medium` or `line`.

**Every figure must mirror on both axes.** Rotational figures of the same tradition
can read as a swastika. A test checks this.

The loom reads its colors at the first layout and not when it is created: a page is
built before it is on screen, and the CSS variables are empty until then.

## Speech

`useSpeech` reads Latvian with the phone's own engine. The phone has one voice, so
all Listen buttons share one state, and it stops when the page is left.

It checks for a Latvian voice first, as a foreign one would read the text wrong. An
engine that is still starting says "not supported", so the question is repeated for
a little over a second before the app says there is no voice.
