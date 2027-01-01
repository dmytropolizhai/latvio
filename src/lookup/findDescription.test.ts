import { beforeEach, describe, expect, it, vi } from 'vitest'
import { LookupError } from './types.ts'

const pages = new Map<string, string | Error>()

vi.mock('./http.ts', () => ({
  getPage: async (url: URL) => {
    const page = pages.get(decodeURIComponent(url.pathname.split('/').at(-1)!))
    if (page instanceof Error) throw page
    return page ?? null
  },
}))
vi.stubGlobal('location', { origin: 'http://localhost' })
const { findDescription } = await import('./tezaurs.ts')

const entry = (headword: string, ...glosses: string[]) =>
  `<span data-test-id="entryNameTitle">${headword}</span>` +
  glosses
    .map(
      (gloss, index) =>
        `<div class="dict_Sense" id="s${index + 1}"><span class="dict_Gloss">${gloss}</span>` +
        `<details><div class="wn-relation-heading">Sinonīmi</div>` +
        `<div class="related-sense"><a href="/x">sinonīms ${index + 1}</a></div></details></div>`,
    )
    .join('')
const nearby = (reason: string, path: string, word: string) =>
  `<div id="similarWords"><span>${reason}</span><a href="/${path}">${word}</a></div><a href="/_search/x">`

const { signal } = new AbortController()

beforeEach(() => pages.clear())

describe('findDescription', () => {
  it('finds names, which have their entry in upper case', async () => {
    pages.set('rīga', nearby('cits burtu lielums: ', 'Rīga:1', 'Rīga'))
    pages.set('Rīga:1', entry('Rīga', 'Latvijas galvaspilsēta.'))
    const { description } = await findDescription('rīga', signal)
    expect(description?.headword).toBe('Rīga')
    expect(description?.senses[0].gloss).toBe('Latvijas galvaspilsēta.')
  })

  it('prefers the base word of a form to a name that is spelled the same', async () => {
    pages.set(
      'bija',
      `<div id="similarWords"><span>cits burtu lielums: </span><a href="/Bija:1">Bija</a>` +
        `<span>forma šķirklī </span><a href="/būt:1">būt</a></div><a href="/_search/x">`,
    )
    pages.set('Bija:1', entry('Bija', 'Upe Brazīlijā.'))
    pages.set('būt:1', entry('būt', 'Eksistēt.'))
    const { description } = await findDescription('bija', signal)
    expect(description?.headword).toBe('būt')
  })

  it('falls back to the name when the base word has no entry', async () => {
    pages.set(
      'sava',
      `<div id="similarWords"><span>forma šķirklī </span><a href="/savs:1">savs</a>` +
        `<span>cits burtu lielums: </span><a href="/Sava:1">Sava</a></div><a href="/_search/x">`,
    )
    pages.set('Sava:1', entry('Sava', 'Upe Balkānos.'))
    const { description } = await findDescription('sava', signal)
    expect(description?.headword).toBe('Sava')
  })

  it('describes a pronoun by its base word, not by a town of that name', async () => {
    pages.set(
      'viņa',
      `<div id="similarWords"><span>cits burtu lielums: </span><a href="/Viņa:1">Viņa</a>` +
        `<span>pamatleksēma šķirklī </span><a href="/viņš:1">viņš</a></div><a href="/_search/x">`,
    )
    pages.set('Viņa:1', entry('Viņa', 'Pilsēta Vjetnamā.'))
    pages.set('viņš:1', entry('viņš', 'Norāda uz personu.'))
    const { description } = await findDescription('viņa', signal)
    expect(description?.headword).toBe('viņš')
  })

  it('asks for the verb even when other base words come first', async () => {
    const base = (path: string, word: string) =>
      `<span>forma šķirklī </span><a href="/${path}">${word}</a>`
    pages.set(
      'varu',
      `<div id="similarWords">${base('vara:1', 'vara<sub>1</sub>')}${base('vara:2', 'vara<sub>2</sub>')}` +
        `${base('vare:1', 'vare')}${base('varēt:1', 'varēt')}</div><a href="/_search/x">`,
    )
    pages.set('vara:1', entry('vara', 'Spēks.'))
    pages.set('varēt:1', new LookupError('network', 'timeout'))
    const { description } = await findDescription('varu', signal)
    expect(description?.headword).toBe('vara')
    // Only a page that was asked for can be missing.
    expect(description?.isPartial).toBe(true)
  })

  it("keeps the word's own description when a base word can't be loaded", async () => {
    pages.set('gāju', entry('gāju', 'Gājputnu.') + nearby('forma šķirklī', 'iet:1', 'iet'))
    pages.set('iet:1', new LookupError('network', 'timeout'))
    const { description } = await findDescription('gāju', signal)
    expect(description?.senses[0].gloss).toBe('Gājputnu.')
    expect(description?.isPartial).toBe(true)
  })

  it('fails when the only entry there is could not be loaded', async () => {
    pages.set('gāja', nearby('forma šķirklī', 'iet:1', 'iet'))
    pages.set('iet:1', new LookupError('network', 'timeout'))
    await expect(findDescription('gāja', signal)).rejects.toThrow('timeout')
  })

  it('takes synonyms only from the senses it shows', async () => {
    pages.set('aizmirst', entry('aizmirst', 'Viens.', 'Divi.', 'Trīs.', 'Četri.'))
    const { description } = await findDescription('aizmirst', signal)
    expect(description?.similar).toEqual(['sinonīms 1', 'sinonīms 2', 'sinonīms 3'])
  })
})
