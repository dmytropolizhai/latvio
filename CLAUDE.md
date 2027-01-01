# Latvio

Android app for people learning Latvian: take a lesson, look up a word, keep it,
practice it as a flashcard. React + TypeScript + Ionic, wrapped with Capacitor. No backend.

## Documentation

The code is documented in `docs/`. Read the page for the part you are about to
change; `docs/README.md` is the index.

| Page | Read it before changing |
| --- | --- |
| `docs/architecture.md` | anything, if you don't know the code yet |
| `docs/lookup.md` | `src/lookup` |
| `docs/storage.md` | `src/store`, or anything that is saved |
| `docs/lessons.md` | `src/lessons`, the path on Home |
| `docs/practice.md` | `src/practice` |
| `docs/interface.md` | `src/pages`, `src/components`, `src/navigation`, `src/theme`, `src/cloth`, `src/speech` |
| `docs/android.md` | `android/`, `src/update`, releases |
| `docs/development.md` | tests and conventions; has steps for common changes |

`PRODUCT.md` says what the app is for and what is out of scope. `README.md` has
setup, building and releasing.

When a change makes one of these pages wrong, update it in the same commit.

## Commands

```sh
pnpm install
pnpm dev           # http://localhost:5173
pnpm exec tsc -b   # types
pnpm lint
pnpm test
pnpm android:apk   # debug APK; needs JDK 21, Android SDK 37 and Node 24+
```

There is no CI: run types, lint and tests before you push.

## Rules

- The phone has the only copy of the user's words. Never change what is saved in a
  way that loses old data, and don't raise the store's `version` without `migrate`.
- If descriptions become better, raise `DESCRIPTION_FORMAT`, or saved words keep the
  old ones.
- Only the translation may fail a lookup, and nothing may delay it.
- Only free services without a key. Credit sources and mark machine translation.
- A lesson's id is saved on the phone: never change or reuse one. Within a lesson no
  two words may share a translation.
- Ionic keeps pages mounted: reset and stop things when a page is left, not when it
  unmounts.
- Open pages with `useOpenPage`, and clean words with `normalizeWord`.
- Figures of the cloth must mirror on both axes.
- Raise `version` in `package.json` only for a release.
- Interface text is in American English.
