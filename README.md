# Latvio

Type a Latvian word, get its translation into the language you picked, its
meaning in Latvian and an example sentence that uses it. Android app; the same code also runs in a browser
for development.

## Stack

- React + Vite + TypeScript, Zustand for the saved language and recent words
- [Ionic](https://ionicframework.com) components in Material Design mode, with
  Latvio's own colours, type and layout on top (`src/theme`)
- [Capacitor](https://capacitorjs.com) wraps the web build into the Android app

## Run it

```sh
pnpm install
pnpm dev          # browser preview at http://localhost:5173
pnpm test         # unit tests for the lookup logic
```

## Android

Needs JDK 21 and the Android SDK (platform 37). `android/local.properties`
must point at the SDK, for example `sdk.dir=/home/you/Android/Sdk`.

```sh
pnpm android:apk  # builds android/app/build/outputs/apk/debug/app-debug.apk
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

`pnpm android:run` builds and starts the app on a connected phone or emulator.
After changing anything in `src/`, run `pnpm android:sync` (the two commands
above do it for you) so the Android project gets the new web build.

## Where the words come from

All four services are free and need no API key.

| What | Service | Notes |
| --- | --- | --- |
| Translation | [MyMemory](https://mymemory.translated.net/doc/spec.php) | Machine translation, about 5,000 characters a day per IP address |
| Latvian description | [Tēzaurs.lv](https://tezaurs.lv) | Up to three meanings (CC BY-SA 4.0), read from the public entry page |
| Example sentence | [Tatoeba](https://api.tatoeba.org) | Sentences written by people (CC BY 2.0 FR), translated by people when available |
| Fallback example | [English Wiktionary](https://en.wiktionary.org) | Usage examples (CC BY-SA 4.0), used when Tatoeba has nothing |

When an example has no human translation into the chosen language, it is
machine-translated and marked as such. Looked-up words are stored on the device
and answered from there next time.

Tēzaurs' official API needs a key, so the app reads the entry page itself. A
change to their markup would show up as "No Latvian description found". The page
has no CORS headers: Android fetches it natively, and `pnpm dev` / `pnpm preview`
proxy it through `/tezaurs/`.

## Layout

```
src/domain/languages.ts   target languages and their service codes
src/lookup/               one client per service + lookupWord, which combines them
src/store/vocabulary.ts   selected language and recent words (persisted)
src/cloth/                the woven cloth: word -> pattern, and its animation
src/theme/                colour, type and spacing tokens; styles of the screen
src/pages, src/components the single screen
android/                  Capacitor's Android project
```

To add a target language, add one line to `TARGET_LANGUAGES`.
