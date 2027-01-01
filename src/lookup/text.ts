const HTML_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  ndash: '–',
  mdash: '—',
  hellip: '…',
}

const utf8 = new TextDecoder('utf-8', { fatal: true })

function latin1Bytes(text: string): Uint8Array {
  return Uint8Array.from(text, (char) => char.charCodeAt(0))
}

/** What the user typed, reduced to a clean lowercase word or phrase. */
export function normalizeWord(input: string): string {
  return input
    .normalize('NFC')
    .replace(/[^\p{L}\p{M}\s'-]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleLowerCase('lv')
}

/** Whether two words differ at most in upper and lower case. */
export function isSameWord(a: string, b: string): boolean {
  return a.toLocaleLowerCase('lv') === b.toLocaleLowerCase('lv')
}

/** Letters that Unicode doesn't take apart into a plain letter and a mark. */
const PLAIN_LETTERS: Record<string, string> = { ł: 'l', ß: 'ss', œ: 'oe', æ: 'ae', ø: 'o', đ: 'd' }

/** For comparing: "Grāmata" and "gramata" come out the same. */
export function withoutDiacritics(word: string): string {
  return word
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[łßœæøđ]/g, (letter) => PLAIN_LETTERS[letter]!)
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

/**
 * Whether `text` is UTF-8 that was read as Latin-1 ("Ð¢ÐµÑÑ" for "Тест").
 * Real Latin-1 text such as "café" is not valid UTF-8, so it doesn't count.
 */
export function isMojibake(text: string): boolean {
  if (!/[\u0080-\u00ff]/.test(text) || /[\u0100-\u{10ffff}]/u.test(text)) return false
  try {
    utf8.decode(latin1Bytes(text))
    return true
  } catch {
    return false
  }
}

/** Undoes the repeated encoding of `isMojibake` text; other text is returned as is. */
export function repairMojibake(text: string): string {
  let repaired = text
  while (isMojibake(repaired)) repaired = utf8.decode(latin1Bytes(repaired))
  return repaired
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

export type TextPart = { text: string; isWord: boolean }

/** Cuts a text into words and what stands between them. A single letter is no word, "e-pasts" is. */
export function splitWords(text: string): TextPart[] {
  return text
    .split(/((?:[\p{L}\p{M}]+-)+[\p{L}\p{M}]+|[\p{L}\p{M}]{2,})/u)
    .map((part, index) => ({ text: part, isWord: index % 2 === 1 }))
    .filter((part) => part.text !== '')
}
