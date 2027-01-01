# Interface

Ionic in Material Design mode provides pages, header, tabs, scrolling, buttons,
segments, the select and toasts. The look is Latvio's own. Interface text is in
American English.

## Navigation

Three tabs, each with its own stack:

| Path | Page |
| --- | --- |
| `/home`, `/dictionary`, `/practice` | the first page of a tab |
| `/<tab>/word/<language>/<word>` | `WordPage`, inside the tab it was opened from |

Any other path leads to `/home`. Build paths with `tabPath` and `wordPath`, and
read the word with `wordFromParam`: Ionic's router passes it on still encoded.

Open pages with `useOpenPage`, not with `router.push`. It ignores the second tap of
a double tap, which would leave a duplicate that takes an extra press of Back.

### Back on Android

`useAndroidBack` in `App.tsx`: from a word to where it was tapped, from another tab
to Home, and from Home out of the app. A page can go first with `useBackButton` and
`PRIORITY.page`; Practice uses that to end the session. Menus and dialogs of Ionic
close before either.

### Pages stay alive

**Ionic keeps a page mounted when another one covers it or the tab changes.** Most
surprises in this code come from that:

- Unmounting is not leaving. Stop or reset things in `useIonViewWillLeave` and
  `useIonViewDidLeave`.
- These hooks take a dependency list, and it is empty if you leave it out. List
  what the callback reads, or it sees old values.
- The same path opened again can bring back the old page with its old state.
  `WordPage` recognizes that in `useIonViewWillEnter` by the direction `forward` and
  starts afresh. A return from another tab keeps the text being typed.
- Several pages can show the same word, so read shared facts from the store and not
  from a copy.

## Pages

- **Home** has the search, `TodayPanel` (what is due), the figures, `WeekChart` and
  `RecentWords`. Until there is a first word it is only the search.
- **Word** shows the translation, description, forms and example. Changing the
  language replaces the page, unless another word is being typed: then the choice is
  kept for that word.
- **Dictionary** lists what `viewDictionary` returns for the search, stage and
  order, 50 rows at a time.
- **Practice** shows `PracticeStart`, `Flashcard` with `GradeButtons`, or
  `SessionSummary`, depending on the session.

## Messages

- `showNotice(message, undo)` shows a toast with Undo above the tabs.
- `ErrorBoundary` catches errors while drawing and offers a restart. It uses no
  Ionic component, since Ionic may be what failed.

## Theme

`theme.css` has the tokens (color, spacing, radius) for light and dark, and the
Ionic variables that follow from them. `home.css` styles search, results and lists;
`learning.css` the overview, dictionary and flashcards. Use a token instead of a
value, and change both themes together.

Dark mode follows the system. Gold means "known"; on a plain page use
`--gold-on-page`, as the bright gold is too pale there.

Accessibility rules that the code keeps:

- a control is at least 44 px high, except words inside a sentence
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
