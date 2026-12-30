# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

People learning Latvian (courses, school, exam preparation) who meet a word they don't know while studying and look it up on their Android phone. They read the meaning in a language they already know.

## Product Purpose

Latvio takes a Latvian word and returns its translation into the chosen language, its meaning in Latvian and an example sentence that uses the word.

Success today is a fast lookup: the learner gets the meaning and one example in seconds and goes back to what they were doing. Study features (keeping and practising words) are a possible later step, not a commitment.

## Positioning

A Latvian-first lookup that answers with the word used in a sentence, preferring sentences written and translated by people and saying so when a machine translated them.

## Operating Context

- One screen: type a word, pick the target language, translate.
- The translation is shown as soon as it arrives; the Latvian description and the example follow.
- Recent words (up to 50) stay on the device and are answered from there without a network call.
- A new lookup needs an internet connection.

## Capabilities and Constraints

- Ships as an Android app only: a React web build wrapped with Capacitor. The browser build is for development. No iOS work.
- UI is built from stock Ionic components in Material Design mode with the default theme. No custom design layer.
- Only free services with no API key. Currently MyMemory (translation, about 5,000 characters a day per IP address), Tēzaurs.lv (Latvian descriptions, read from its public pages), Tatoeba (example sentences) and English Wiktionary (fallback examples).
- No accounts and no backend. Data stays on the device; the app talks only to the public word services.
- Target languages: Ukrainian (default), Russian, English, German, Polish, Lithuanian, Estonian, Spanish, French, Italian.
- The interface is currently English. Whether it stays English or gets localised is undecided.
- Publishing (Play Store, signing, release pipeline) is out of scope.

## Brand Commitments

- Name: Latvio.
- No logo or other brand assets have been supplied.

## Evidence on Hand

- A working app with unit tests for the lookup logic.
- Descriptions come from Tēzaurs.lv (CC BY-SA 4.0) and need visible credit.
- Example sentences come from Tatoeba (CC BY 2.0 FR) and Wiktionary (CC BY-SA 4.0); both need visible credit.
- There are no users, testimonials, usage figures or press on record. Do not invent any.

## Product Principles

1. Lookup comes first. Nothing added later may slow the path from a typed word to its meaning.
2. The translation never waits on the description or the example, and a missing one never fails the lookup.
3. Say where an answer came from: credit sources and mark machine translation.
4. Use what the stock design system already offers before building anything custom.
5. Stay free and self-contained: no keys, no accounts, no server to run.
