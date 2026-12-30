const HTML_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
}

/** What the user typed, reduced to a clean lowercase word or phrase. */
export function normalizeWord(input: string): string {
  return input
    .replace(/[^\p{L}\p{M}\s'-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleLowerCase('lv')
}

export function decodeEntities(text: string): string {
  return text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (entity, body: string) => {
    if (body.startsWith('#')) {
      const isHex = body[1]?.toLowerCase() === 'x'
      const codePoint = Number.parseInt(body.slice(isHex ? 2 : 1), isHex ? 16 : 10)
      return Number.isInteger(codePoint) && codePoint <= 0x10ffff
        ? String.fromCodePoint(codePoint)
        : entity
    }
    return HTML_ENTITIES[body.toLowerCase()] ?? entity
  })
}

export function htmlToText(html: string): string {
  return decodeEntities(html.replace(/<[^>]*>/g, ''))
    .replace(/\s+/g, ' ')
    .trim()
}

export function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Position of `word` in `text` as a whole word, ignoring case. */
export function findWord(text: string, word: string): { start: number; end: number } | null {
  if (!word) return null
  const pattern = new RegExp(
    `(?<![\\p{L}\\p{N}])${escapeRegExp(word)}(?![\\p{L}\\p{N}])`,
    'iu',
  )
  const match = pattern.exec(text)
  return match ? { start: match.index, end: match.index + match[0].length } : null
}

export type HighlightedText = { before: string; match: string; after: string }

export function splitAtWord(text: string, word: string | null): HighlightedText | null {
  const position = word ? findWord(text, word) : null
  if (!position) return null
  return {
    before: text.slice(0, position.start),
    match: text.slice(position.start, position.end),
    after: text.slice(position.end),
  }
}
