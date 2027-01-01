# Development

## Checks

```sh
pnpm exec tsc -b   # types
pnpm lint          # oxlint
pnpm test          # vitest, a few seconds
pnpm build         # types and the production build
```

There is no CI, so run them before you push. After a change to a plugin or to
`android/`, build the APK too.

## Tests

Tests are next to the code as `*.test.ts` and run in Node, without a browser or the
network. They cover the logic; there are none for components.

- Parsers are tested with small pieces of the real markup or answers.
- Modules that make requests are replaced with `vi.mock`, see
  `findDescription.test.ts`.
- The store is tested with a fake `localStorage` and a fresh import per test, see
  `openStore` in `vocabulary.test.ts`.
- `session.test.ts` uses fake timers, because of the protection against double taps.

Look at changes on screen with `pnpm dev`, at a phone's width, in light and dark.
It uses the real services: a day of trying can use up MyMemory's limit, and the app
then says so. Speech, the back button, the keyboard and updates only work properly
on a device.

## Conventions

- Strict TypeScript without `enum` (`erasableSyntaxOnly`): use
  `as const satisfies` and union types. Imports end in `.ts` or `.tsx`.
- States are unions with a `status`, not sets of booleans.
- Booleans read as a question: `isRevealed`, `hasFailed`, `canSubmit`.
- Comments say why, or what would go wrong otherwise. They don't repeat the code.
- No abstraction for a single use, and no dependency for what is a few lines.
- Interface text is in American English ("practice" also as a verb).

## Common changes

### Add a lesson

See [lessons.md](lessons.md#add-a-lesson).

### Add a target language

Add a line to `TARGET_LANGUAGES` in `src/domain/languages.ts`: the two-letter code
for MyMemory, the three-letter code for Tatoeba, and the language's own name. Every
word of the course in `src/lessons/course.ts` then needs a translation into it; the
types and the tests say which are missing. If it
has letters that don't come apart into a letter and a mark, add them to
`PLAIN_LETTERS` in `text.ts`, for the dictionary search.

### Repair reading Tēzaurs

1. Save the page of a word that fails, and find what moved.
2. Change the expression in `tezaurs.ts` or `conjugation.ts`, and add the new markup
   to the tests.
3. Try some words that differ: "iet" (verb), "gāju" (form and noun), "rīga" (name),
   "viņa" (pronoun), "varu" (many base words), "gramata" (misspelled).
4. Raise `DESCRIPTION_FORMAT` in `vocabulary.ts` if wrong answers may have been
   saved ([storage.md](storage.md#changing-the-format)).

### Add a source of words

Write a client in `src/lookup` that uses `getJson`, keep the choice among its
answers in a pure function, and call it from `lookupWord.ts` so that its failure
doesn't fail the lookup. It has to be free and without a key. Add its credit to
`credits.ts` and to the table in the README.

### Save something new

See [storage.md](storage.md#changing-the-format).
