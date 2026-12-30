import { htmlToText } from './text.ts'
import type { Conjugation, ConjugationClass, Mood, Person, Tense } from './types.ts'

const LEXEME = '<div class="dict_Lexeme">'
/** "Indicative mood": only verbs have it, so it tells their tables from those of nouns. */
const INDICATIVE = /Īstenības izteiksme:<table.*?<tbody>(.*?)<\/tbody>/s
const INFINITIVE = /<span class="sv_VR"[^>]*>(.*?)<\/span>/s
const GRAMMAR = /<span class="dict_Verbalization">(.*?)<\/span>/s
/** A less usual form with a note, such as "eima (novecojis)" (dated). */
const NOTED_FORM = /[^,<>]*<span class="dict_MorphoTable_usage">[^<]*<\/span>/g

export const TENSES = ['present', 'past', 'future'] as const satisfies readonly Tense[]
export const PERSONS = ['es', 'tu', 'viņš', 'mēs', 'jūs'] as const satisfies readonly Person[]

const MOOD_NAMES = {
  imperative: 'Pavēles izteiksme',
  conditional: 'Vēlējuma izteiksme',
  debitive: 'Vajadzības izteiksme',
  reported: 'Atstāstījuma izteiksme',
} as const satisfies Record<Mood, string>

/** Splits "iesiet, iesit" into its variants. */
function toForms(html: string): string[] {
  return htmlToText(html.replace(NOTED_FORM, ''))
    .split(',')
    .map((form) => form.trim())
    .filter((form) => /\p{L}/u.test(form))
}

function parseClass(grammar: string): ConjugationClass | null {
  if (/nekārtns/.test(grammar)) return 'irregular'
  const number = /([123])\. konjugācijas/.exec(grammar)?.[1]
  return (number as ConjugationClass | undefined) ?? null
}

function parseMood(html: string, name: string): string[] {
  const start = html.indexOf(`${name}:`)
  if (start === -1) return []
  const next = html.indexOf('<div class="sub-morphology">', start)
  const block = html.slice(start, next === -1 ? undefined : next).replace(NOTED_FORM, '')
  return Array.from(block.matchAll(/<span class="inflection">(.*?)<\/span>/gs), ([, forms]) =>
    toForms(forms),
  ).flat()
}

/** Reads the conjugation of the first verb on a Tēzaurs entry page. */
export function parseConjugation(html: string): Conjugation | null {
  const verb = html
    .split(LEXEME)
    .slice(1)
    .find((lexeme) => INDICATIVE.test(lexeme))
  if (!verb) return null

  // Rows are 1st, 2nd and 3rd person. The first two have a singular and a plural
  // cell per tense; the 3rd person has one cell for both.
  const rows = INDICATIVE.exec(verb)![1]
    .split(/<tr\b[^>]*>/)
    .slice(1)
    .map((row) => Array.from(row.matchAll(/<td[^>]*>(.*?)<\/td>/gs), ([, cell]) => toForms(cell)))
  const [first, second, third] = rows
  if (first?.length !== 6 || second?.length !== 6 || third?.length !== 3) return null

  const tense = (index: number): Record<Person, string[]> => ({
    es: first[index * 2],
    tu: second[index * 2],
    viņš: third[index],
    mēs: first[index * 2 + 1],
    jūs: second[index * 2 + 1],
  })

  return {
    infinitive: htmlToText(INFINITIVE.exec(verb)?.[1] ?? ''),
    class: parseClass(GRAMMAR.exec(verb)?.[1] ?? ''),
    tenses: { present: tense(0), past: tense(1), future: tense(2) },
    moods: {
      imperative: parseMood(verb, MOOD_NAMES.imperative),
      conditional: parseMood(verb, MOOD_NAMES.conditional),
      debitive: parseMood(verb, MOOD_NAMES.debitive),
      reported: parseMood(verb, MOOD_NAMES.reported),
    },
  }
}

/** The tenses `word` can be in: "mazgājos" is both present and past. */
export function findTenses(conjugation: Conjugation, word: string): Tense[] {
  return TENSES.filter((tense) =>
    PERSONS.some((person) => conjugation.tenses[tense][person].includes(word)),
  )
}
