# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

People learning Latvian (courses, school, exam preparation) who meet a word they don't know while studying and look it up on their Android phone. They read the meaning in a language they already know.

## Product Purpose

Latvio takes a Latvian word and returns its translation into the chosen language, its meaning in Latvian and an example sentence that uses the word.

Success today is a fast lookup: the learner gets the meaning and one example in seconds and goes back to what they were doing. Words can be kept in a dictionary on the device and practised there as flashcards, spaced out so that each comes back shortly before it would be forgotten.

## Positioning

A Latvian-first lookup that answers with the word used in a sentence, preferring sentences written and translated by people and saying so when a machine translated them.

## Operating Context

- Three tabs: Home, Dictionary and Practice. The app opens on Home.
- Home starts with the lookup: type a word, pick the target language, translate. Below it is the overview: words to practise today, words kept and known, days in a row, the last seven days and the recent words.
- A word opens on a page of its own inside the tab it was tapped in, so going back returns there.
- Dictionary lists the kept words with how well each is known. It can be searched (with or without diacritics), filtered by stage and sorted; words are removed by swiping, with an undo.
- Practice asks for up to 20 words at a time, Latvian first, translation first or mixed. The answers are Forgot, Knew it and Easy. Extra practice is possible when nothing is due and doesn't change the schedule.
- The translation is shown as soon as it arrives; the Latvian description and the example follow.
- Recent words (up to 50) and the words added to the dictionary stay on the device and are answered from there without a network call.
- Every word of the Latvian description, and every similar word, can be tapped to look it up.
- Verbs, and forms of verbs, show their conjugation, opened at the tense of the looked-up form.
- The example sentence can be read aloud by the phone's text-to-speech engine, if it has a Latvian voice.
- A new lookup needs an internet connection.

## Capabilities and Constraints

- Ships as an Android app only: a React web build wrapped with Capacitor. The browser build is for development. No iOS work.
- UI has its own look (tokens in `src/theme`, the woven cloth in `src/cloth`) on top of Ionic in Material Design mode. Ionic still provides the page, header, scrolling, buttons, select and loading placeholders.
- Only free services with no API key. Currently MyMemory (translation, about 5,000 characters a day per IP address), Tēzaurs.lv (Latvian descriptions, synonyms and verb forms, read from its public pages), Tatoeba (example sentences) and English Wiktionary (fallback examples).
- No accounts and no backend. Data stays on the device; the app talks only to the public word services and to GitHub, which it asks for new releases.
- Target languages: Ukrainian (default), Russian, English, German, Polish, Lithuanian, Estonian, Spanish, French, Italian.
- The interface is currently English. Whether it stays English or gets localised is undecided.
- Releases are signed APKs on GitHub, and the app offers newer ones itself. Play Store publishing and an automated release pipeline are out of scope.

## Brand Commitments

- Name: Latvio.
- No logo or other brand assets have been supplied.
- Visual identity: a woven belt in carmine, white and gold. Each letter of the word on screen is one figure; letters with diacritics get a gold centre. No mascots.
- Figures must stay mirrored on both axes: rotational folk figures can read as a swastika.

## Evidence on Hand

- A working app with unit tests for the lookup logic.
- Descriptions come from Tēzaurs.lv (CC BY-SA 4.0) and need visible credit.
- Example sentences come from Tatoeba (CC BY 2.0 FR) and Wiktionary (CC BY-SA 4.0); both need visible credit.
- There are no users, testimonials, usage figures or press on record. Do not invent any.

## Product Principles

1. Lookup comes first. Nothing added later may slow the path from a typed word to its meaning.
2. The translation never waits on the description or the example, and a missing one never fails the lookup.
3. Say where an answer came from: credit sources and mark machine translation.
4. Use what Ionic already offers for behaviour before building anything custom; the look comes from the tokens in `src/theme`.
5. Decoration never delays an answer, and everything it shows is also there as text.
6. Stay free and self-contained: no keys, no accounts, no server to run.
