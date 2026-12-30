import { getJson } from './http.ts'
import { htmlToText, wordCount } from './text.ts'

const ENDPOINT = 'https://en.wiktionary.org/api/rest_v1/page/definition/'

type WiktionaryExample = { example?: string; translation?: string }

export type WiktionaryResponse = {
  lv?: { definitions?: { parsedExamples?: WiktionaryExample[] }[] }[]
}

export type WiktionaryUsage = {
  text: string
  /** The inflected form Wiktionary marked in bold. */
  highlight: string | null
  english: string | null
}

/** Usage examples are mostly short collocations; favour the phrase-like ones. */
function score(usage: WiktionaryUsage): number {
  return (wordCount(usage.text) >= 3 ? 2 : 0) + (usage.text.includes(',') ? 0 : 1)
}

export function pickUsage(response: WiktionaryResponse): WiktionaryUsage | null {
  const usages = (response.lv ?? [])
    .flatMap((entry) => entry.definitions ?? [])
    .flatMap((definition) => definition.parsedExamples ?? [])
    .flatMap((parsed): WiktionaryUsage[] => {
      if (!parsed.example) return []
      const bold = /<b>(.*?)<\/b>/.exec(parsed.example)
      return [
        {
          text: htmlToText(parsed.example),
          highlight: bold ? htmlToText(bold[1]) : null,
          english: parsed.translation ? htmlToText(parsed.translation) : null,
        },
      ]
    })
    .filter((usage) => usage.text)

  return usages.reduce<WiktionaryUsage | null>(
    (best, usage) => (best && score(best) >= score(usage) ? best : usage),
    null,
  )
}

export async function findUsage(word: string, signal: AbortSignal): Promise<WiktionaryUsage | null> {
  const url = new URL(ENDPOINT + encodeURIComponent(word))
  const response = await getJson<WiktionaryResponse>(url, signal)
  return response ? pickUsage(response) : null
}
