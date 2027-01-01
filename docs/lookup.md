# Looking up a word

Code: `src/lookup`. Everything here works with the types in `types.ts`.

## Files

| File | Job |
| --- | --- |
| `useLookup.ts` | The hook for the word page: one lookup at a time, its state on screen, saving what arrives |
| `lookupWord.ts` | Asks all services, reports each part, chooses the example |
| `mymemory.ts` | Translation |
| `tezaurs.ts`, `conjugation.ts` | Latvian description, similar words, verb forms, suggestions |
| `tatoeba.ts`, `wiktionary.ts` | Example sentences |
| `http.ts` | The only place that makes requests; turns failures into `LookupError` |
| `text.ts` | Cleaning, comparing and cutting up text |
| `tezaursSite.ts` | Addresses shared with `vite.config.ts`; must stay free of browser code |

## The result

A `LookupResult` has a word, a language, a translation and two parts:

- `description`: `found`, `none` (with `suggestions` of similar spelling) or `failed`
- `example`: `found`, `none` or `failed`

`none` is an answer: the service was asked and has nothing, so it is not asked
again. `failed` means nobody knows yet. Keep the two apart, because `isComplete`
decides from them whether opening a word makes requests.

`LookupProgress` is the same while it loads, with the extra status `loading`.

A description can also be **partial** (`isPartial`): good enough to show, but
asked for again. That happens when a page it needed could not be loaded, and to
descriptions saved by an older version of the app.

### Merging

The same word can be in the recent words, in the dictionary and on several open
pages, each knowing something else. `mergeLookups` joins two results and never
trades something for nothing:

- an answer beats a failure, and a full description beats a partial one
- a found description is never replaced by `none`
- of two partial descriptions the new one wins, but keeps the old conjugation if
  it has none of its own

Use it whenever a result is stored over another one.

## Requests and errors

`getJson` uses `fetch`. `getPage` uses `CapacitorHttp`, which on Android goes
around CORS; Tēzaurs sends no CORS headers. In the browser, Vite proxies
`/tezaurs/` to the site, in `pnpm dev` and `pnpm preview` alike.

Both give up after 15 seconds, return `null` for 404 and otherwise throw a
`LookupError` of one kind:

| Kind | Cause |
| --- | --- |
| `network` | no connection, or no answer in time |
| `quota` | status 429, or MyMemory's own "daily limit" answer |
| `service` | any other status, or an answer that can't be read |

The user sees the kind only when the translation fails (`ERROR_MESSAGES` in
`WordPage.tsx`). `CapacitorHttp` can't be canceled: an aborted page is thrown
away once it arrives.

## Life of a lookup

`useLookup` runs one lookup per page. A new one cancels the one before.

- **Going back before the translation arrived** cancels it. There is nothing worth
  remembering yet, and the word must not show up in the recent words later.
- **Going back after that**, or changing the tab at any time, lets it finish. A flashcard needs the other parts too.
- **A failed translation** aborts the requests for the other parts.

## The services

### MyMemory: translation

Free without a key, about 5,000 characters a day per IP address. It mixes
machine translation with translations that people sent in, which are uneven for
single words. `pickTranslation` prefers the machine's answer, then an entry whose
source is exactly the word, then the service's own choice.

Some entries are encoded twice ("Ð¢ÐµÑÑ" for "Тест"). `isMojibake` recognizes
them, an intact candidate beats them, and `repairMojibake` is the last resort.

### Tēzaurs: description, similar words, verb forms

The official API needs a key, so the app reads the public entry page with
regular expressions. **This is the most fragile code of the app.** If the site
changes its markup, lookups report "No Latvian description found" and nothing
crashes.

From a page, `parsePage` reads up to 3 meanings, up to 8 synonyms of exactly
those meanings (the synonyms of a meaning that isn't shown could mean the
opposite), the conjugation, and the entries the site offers next to the word:

| Reason given by the site | Meaning | Used as |
| --- | --- | --- |
| `forma šķirklī` | "gāju" is a form of "iet" | base word |
| `pamatleksēma šķirklī` | "viņa" is listed under "viņš" | base word |
| `cits burtu lielums` | "rīga" exists as "Rīga" | name |
| others | similar spelling | suggestion |

`findDescription` then decides:

1. The word's own entry, if it has one, gives the meanings.
2. Without a conjugation of its own, up to two base words are loaded too: the
   first one, and a verb if there is one. "varu" is listed under "vara" twice and
   "vare" before "varēt", and only the last has verb forms.
3. If none of them has an entry, the name is tried. It comes last on purpose:
   "viņa" is also a city in Vietnam.
4. If there is still nothing, the other words become "Did you mean".

`parseConjugation` takes the first verb on the page. The heading for the
indicative mood tells a verb's table from a noun's.

### Tatoeba and Wiktionary: the example

Both are asked at once, and `findExample` takes the best of:

1. a Tatoeba sentence that somebody translated into the target language
2. any other Tatoeba sentence, machine-translated
3. a usage example from English Wiktionary, machine-translated (for English, its
   own translation if it has one)

Tatoeba lets a client make about one request every three seconds, so everything
is asked for in one call. `machineTranslated` and `source` travel with the
example, because the credit under it is required.

## Text

- `normalizeWord` is the only way from typed or tapped text to a word: composed
  letters (NFC), no punctuation, lower case in Latvian rules. Its result is the
  key for everything that is saved.
- `withoutDiacritics` is for comparing only. It also maps letters that Unicode
  doesn't take apart, such as "ł" and "ß".
- `findWord` marks a word in a sentence, and only as a whole word.
- `splitWords` cuts a description into words to tap. "e-pasts" is one word; a
  letter on its own is none.
