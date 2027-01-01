# Latvio

Type a Latvian word, get its translation into the language you picked, its
meaning in Latvian, similar words and an example sentence that can be read
aloud. Verbs come with their conjugation. Any word of the description can be
tapped to translate it. Words can be kept in a dictionary on the device and
practised as flashcards with spaced repetition. The app opens on a path of short
lessons that teach first words and phrases and hand them to the same flashcards.
Android app; the same code also runs in a browser for development.

## Stack

- React + Vite + TypeScript, Zustand for everything that is saved on the device
- [Ionic](https://ionicframework.com) components in Material Design mode, with
  Latvio's own colours, type and layout on top (`src/theme`)
- [Capacitor](https://capacitorjs.com) wraps the web build into the Android app

## Run it

```sh
pnpm install
pnpm dev          # browser preview at http://localhost:5173
pnpm test         # unit tests for the logic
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

## Releases and updates

On start (and again when reopened after six hours) the app asks GitHub for the
[latest release](https://github.com/dmytropolizhai/latvio/releases/latest). If
its version is higher than the installed one and it has an `.apk` attached, the
app offers to download and install it. Drafts and pre-releases are ignored.

### One-time setup: the signing key

Android only installs an update signed with the same key as the installed app.
Back this key up: if it is lost, users have to uninstall the app to get newer
versions.

```sh
keytool -genkeypair -keystore android/latvio.jks -alias latvio \
  -keyalg RSA -keysize 2048 -validity 10000
```

Then create `android/keystore.properties` (both files are ignored by git):

```properties
storeFile=latvio.jks
storePassword=...
keyAlias=latvio
keyPassword=...
```

### Publishing a release

1. Raise `version` in `package.json`, for example to `0.2.0`, and push it. The
   Android version name and code are derived from it.
2. Build the signed APK and publish it with the matching tag:

```sh
pnpm android:release
gh release create v0.2.0 --generate-notes \
  android/app/build/outputs/apk/release/app-release.apk
```

Give users this APK from the start: a debug build is signed with a different
key and can't be updated to a release.

## Where the words come from

All four services are free and need no API key.

| What | Service | Notes |
| --- | --- | --- |
| Translation | [MyMemory](https://mymemory.translated.net/doc/spec.php) | Machine translation, about 5,000 characters a day per IP address |
| Latvian description | [Tēzaurs.lv](https://tezaurs.lv) | Up to three meanings (CC BY-SA 4.0), read from the public entry page |
| Similar words, conjugation, spelling suggestions | [Tēzaurs.lv](https://tezaurs.lv) | From the same page as the description |
| Example sentence | [Tatoeba](https://api.tatoeba.org) | Sentences written by people (CC BY 2.0 FR), translated by people when available |
| Fallback example | [English Wiktionary](https://en.wiktionary.org) | Usage examples (CC BY-SA 4.0), used when Tatoeba has nothing |

When an example has no human translation into the chosen language, it is
machine-translated and marked as such. Looked-up words are stored on the device
and answered from there next time.

Sentences are read aloud by the phone's own text-to-speech engine, which needs a
Latvian voice. Without one the app says so instead of using a foreign voice.

Tēzaurs' official API needs a key, so the app reads the entry page itself. A
change to their markup would show up as "No Latvian description found". The page
has no CORS headers: Android fetches it natively, and `pnpm dev` / `pnpm preview`
proxy it through `/tezaurs/`.

## How practice is scheduled

A small version of SM-2 that counts in whole days (`src/practice/schedule.ts`).
A word that was known comes back after 1 day, then 3, then about 2.5 times later
each time, up to a year; Easy makes the steps longer. A forgotten word is asked
again in the same session and starts over at 1 day, or 2 if it was easy then.
Words that are still remembered after 21 days count as known.

Removing a word from the dictionary keeps its review, so adding it again
continues where it was.

## Layout

How the code works is explained in [docs/](docs/README.md).

```
src/domain/languages.ts   target languages and their service codes
src/lessons/              the course that ships with the app, and a lesson under way
src/lookup/               one client per service + lookupWord, which combines them
src/update/               finds, downloads and installs new releases
src/speech/               reads Latvian text aloud
src/store/vocabulary.ts   language, recent words, dictionary, reviews, activity and finished lessons (persisted)
src/practice/             when a word is due, the session under way, calendar days
src/navigation/           paths of the tabs, lessons and words, Android's back button
src/cloth/                the woven cloth: word -> pattern, and its animation
src/theme/                colour, type and spacing tokens; styles of the screen
src/pages                 Home, Look up, Dictionary, Practice, a lesson and the page of one word
src/components            what the pages are made of
android/                  Capacitor's Android project
```

To add a target language, add one line to `TARGET_LANGUAGES` and translate the
words of the course into it.
