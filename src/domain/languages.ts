type LanguageDefinition = {
  /** ISO 639-1 code, as MyMemory expects it. */
  code: string
  /** ISO 639-3 code, as Tatoeba expects it. */
  tatoebaCode: string
  /** Name of the language in that language. */
  name: string
}

export const TARGET_LANGUAGES = [
  { code: 'uk', tatoebaCode: 'ukr', name: 'Українська' },
  { code: 'ru', tatoebaCode: 'rus', name: 'Русский' },
  { code: 'en', tatoebaCode: 'eng', name: 'English' },
  { code: 'de', tatoebaCode: 'deu', name: 'Deutsch' },
  { code: 'pl', tatoebaCode: 'pol', name: 'Polski' },
  { code: 'lt', tatoebaCode: 'lit', name: 'Lietuvių' },
  { code: 'et', tatoebaCode: 'est', name: 'Eesti' },
  { code: 'es', tatoebaCode: 'spa', name: 'Español' },
  { code: 'fr', tatoebaCode: 'fra', name: 'Français' },
  { code: 'it', tatoebaCode: 'ita', name: 'Italiano' },
] as const satisfies readonly LanguageDefinition[]

export type TargetLanguage = (typeof TARGET_LANGUAGES)[number]
export type TargetLanguageCode = TargetLanguage['code']

export const DEFAULT_LANGUAGE_CODE = 'uk' satisfies TargetLanguageCode

export function getLanguage(code: TargetLanguageCode): TargetLanguage {
  return TARGET_LANGUAGES.find((language) => language.code === code)!
}

export function isTargetLanguageCode(value: unknown): value is TargetLanguageCode {
  return TARGET_LANGUAGES.some((language) => language.code === value)
}
