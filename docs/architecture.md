# Architecture

Latvio is a single-page React app that Capacitor wraps into an Android app. It
has no backend: the lessons ship with it, it talks straight to public word
services, and everything the user keeps stays on the phone.

## The parts

```mermaid
flowchart TD
  pages["pages<br/>Home, Lesson, Look up,<br/>Dictionary, Practice, Word"] --> components
  pages --> lessons["lessons<br/>the course, a lesson under way"]
  pages --> lookup["lookup<br/>one client per service"]
  pages --> practice["practice<br/>due words, session"]
  components --> speech
  components --> cloth
  components --> update
  lessons --> store["store<br/>saved on the device"]
  lookup --> store
  practice --> store
  components --> store
  lookup --> services(["MyMemory, Tēzaurs,<br/>Tatoeba, Wiktionary"])
  update --> github(["GitHub releases"])
  store --> localStorage(["localStorage"])
```

| Folder | Holds |
| --- | --- |
| `src/main.tsx` | Start: Ionic in Material Design mode, styles, status bar |
| `src/App.tsx` | The tabs, their routes and Android's back button |
| `src/pages` | The six screens. They connect the stores to the components |
| `src/components` | What the screens are made of, and small helpers for wording and lists |
| `src/navigation` | Paths, opening a page, the back button |
| `src/domain` | The target languages |
| `src/lessons` | The course that ships with the app, and the steps of a lesson |
| `src/lookup` | Clients of the word services, and the code that combines them |
| `src/store` | The persisted state |
| `src/practice` | Spaced repetition |
| `src/speech` | Reading Latvian aloud |
| `src/update` | Finding and installing a new release |
| `src/cloth` | The woven cloth at the top of most pages |
| `src/theme` | Tokens and styles |

Most of what can be decided without React or the network is a plain function with
tests next to it: `schedule.ts`, `calendar.ts`, `run.ts`, `pattern.ts`, `text.ts`, the
`pick…` and `parse…` functions of the clients, `dictionaryView.ts`. Hooks and
components stay thin around them.

## State

| Where | What | Survives a restart |
| --- | --- | --- |
| `useVocabularyStore` ([storage.md](storage.md)) | language, recent words, dictionary, reviews, activity, direction of the cards, finished lessons | yes |
| `useSession` ([practice.md](practice.md)) | the practice under way | no, but every answer is stored at once |
| `useVoice` in `useSpeech.ts` | who is speaking, and whether that failed | no |
| `useNotice` in `notice.ts` | the last message with an Undo | no |
| `useStorageFailure` in `safeStorage.ts` | whether the last write failed | no |
| `useState` in a page | text being typed, filters, the lesson under way ([lessons.md](lessons.md)) | no |

All the stores are Zustand. There is no context provider and no reducer.

## What happens when a word is looked up

1. `SearchForm` cleans the text with `normalizeWord` and hands it to the page,
   which opens `/lookup/word/uk/iet`. A word is always a page of its own.
2. `WordPage` reads the word and the language from the path and calls `lookup`
   from `useLookup`.
3. `findKnown` looks in the recent words and the dictionary. If everything is
   there, it is shown and no request is made.
4. Otherwise `lookupWord` asks MyMemory for the translation, Tēzaurs for the
   description and Tatoeba and Wiktionary for an example, all at once.
5. As soon as the translation is there, the page shows it and `remember` saves
   the word. The other parts show as loading.
6. Each part that arrives is shown, and stored by `complete`. A part that fails
   is stored as failed and is asked for again the next time the word is opened.

Only the translation can fail a lookup. That is a product principle, and the
reason a result is made of parts that each have a status of their own.
