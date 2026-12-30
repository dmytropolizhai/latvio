import { describe, expect, it } from 'vitest'
import { pickTranslation } from './mymemory.ts'
import { pickSentence } from './tatoeba.ts'
import { parseEntry } from './tezaurs.ts'
import { decodeEntities, findWord, htmlToText, normalizeWord, splitAtWord } from './text.ts'
import { pickUsage } from './wiktionary.ts'

describe('normalizeWord', () => {
  it('lowercases and trims, keeping Latvian diacritics', () => {
    expect(normalizeWord('  Māja ')).toBe('māja')
    expect(normalizeWord('ĶIRSIS')).toBe('ķirsis')
  })

  it('drops punctuation and search operators', () => {
    expect(normalizeWord('"labu   rītu!"')).toBe('labu rītu')
    expect(normalizeWord('=māja*')).toBe('māja')
    expect(normalizeWord('?!')).toBe('')
  })
})

describe('findWord', () => {
  it('matches whole words only, ignoring case', () => {
    expect(findWord('Māja ir liela.', 'māja')).toEqual({ start: 0, end: 4 })
    expect(findWord('Viņš ir mājās.', 'māja')).toBeNull()
    expect(findWord('Šī ir Āra durvis', 'āra')).toEqual({ start: 6, end: 9 })
  })
})

describe('splitAtWord', () => {
  it('splits around the highlighted form', () => {
    expect(splitAtWord('Šī māja ir mana.', 'māja')).toEqual({
      before: 'Šī ',
      match: 'māja',
      after: ' ir mana.',
    })
  })

  it('gives up when the form is absent or unknown', () => {
    expect(splitAtWord('Šī māja ir mana.', 'galds')).toBeNull()
    expect(splitAtWord('Šī māja ir mana.', null)).toBeNull()
  })
})

describe('html helpers', () => {
  it('decodes named and numeric entities', () => {
    expect(decodeEntities('it&#39;s &amp; &quot;ok&quot; &#x41; &unknown;')).toBe(
      'it\'s & "ok" A &unknown;',
    )
  })

  it('strips tags', () => {
    expect(htmlToText('ieslēgt <b>ledusskapi</b>')).toBe('ieslēgt ledusskapi')
  })
})

describe('pickTranslation', () => {
  it('prefers the machine translation over noisy memories', () => {
    const response = {
      responseData: { translatedText: '- Book.' },
      matches: [
        { segment: 'Grāmatu.', translation: '- Book.', 'created-by': 'Public_Corpora' },
        { segment: 'grāmatu', translation: 'book', 'created-by': 'MT!' },
      ],
    }
    expect(pickTranslation(response, 'grāmatu')).toBe('book')
  })

  it('falls back to an exact memory and strips stray punctuation', () => {
    const response = {
      responseData: { translatedText: 'running.' },
      matches: [
        { segment: 'skriet.', translation: 'running.', 'created-by': 'MateCat' },
        { segment: 'Skriet', translation: 'Run.', 'created-by': 'MateCat' },
      ],
    }
    expect(pickTranslation(response, 'skriet')).toBe('Run')
  })

  it('keeps sentence punctuation', () => {
    const response = { responseData: { translatedText: 'This house is mine.' } }
    expect(pickTranslation(response, 'Šī māja ir mana.')).toBe('This house is mine.')
  })

  const garbled = (text: string) => String.fromCharCode(...new TextEncoder().encode(text))

  it('prefers an intact memory over a double-encoded one', () => {
    const response = {
      responseData: { translatedText: garbled('Тестувати...') },
      matches: [
        { segment: 'Tests', translation: garbled('Тестувати...') },
        { segment: 'Tests', translation: 'Тест' },
      ],
    }
    expect(pickTranslation(response, 'tests')).toBe('Тест')
  })

  it('repairs a double-encoded translation when it is the only one', () => {
    // "Р" ends in the byte 0xA0, which trimming would otherwise eat.
    const response = { responseData: { translatedText: garbled('СССР') } }
    expect(pickTranslation(response, 'psrs')).toBe('СССР')
  })

  it('leaves accented Latin text alone', () => {
    const response = { responseData: { translatedText: 'café' } }
    expect(pickTranslation(response, 'kafejnīca')).toBe('café')
  })

  it('returns null when there is nothing usable', () => {
    expect(pickTranslation({ responseData: { translatedText: '' } }, 'māja')).toBeNull()
  })
})

describe('pickSentence', () => {
  it('prefers a real sentence and its direct translation', () => {
    const sentences = [
      { text: 'Viņa māja.', translations: [{ text: 'Її будинок.', is_direct: true }] },
      {
        text: 'Šī māja ir mana.',
        translations: [
          { text: 'Цей будинок належить мені.', is_direct: false },
          { text: 'Цей будинок мій.', is_direct: true },
        ],
      },
    ]
    expect(pickSentence(sentences, 'māja')).toEqual({
      text: 'Šī māja ir mana.',
      translation: 'Цей будинок мій.',
    })
  })

  it('prefers a translated sentence over a shorter untranslated one', () => {
    const sentences = [
      { text: 'Tā ir māja.', translations: [] },
      { text: 'Šī māja ir ļoti veca.', translations: [{ text: 'Цей будинок дуже старий.' }] },
    ]
    expect(pickSentence(sentences, 'māja')).toEqual({
      text: 'Šī māja ir ļoti veca.',
      translation: 'Цей будинок дуже старий.',
    })
  })

  it('falls back to an untranslated sentence', () => {
    expect(pickSentence([{ text: 'Viņa māja.' }, { text: 'Tā ir māja.' }], 'māja')).toEqual({
      text: 'Tā ir māja.',
      translation: null,
    })
  })

  it('skips sentences that only contain another form of the word', () => {
    expect(pickSentence([{ text: 'Es esmu mājās.' }], 'māja')).toBeNull()
  })
})

describe('pickUsage', () => {
  it('picks a phrase-like example and the bolded form', () => {
    const response = {
      lv: [
        {
          definitions: [
            {
              parsedExamples: [
                { example: 'darba <b>galds</b>', translation: 'work <b>table</b>' },
                {
                  example: 'četrstūrains, apaļš, garš <b>galds</b>',
                  translation: 'rectangular, round, long <b>table</b>',
                },
                {
                  example: 'izņemt grāmatu no <b>galda</b>',
                  translation: 'to take a book from the <b>table</b>',
                },
              ],
            },
          ],
        },
      ],
    }
    expect(pickUsage(response)).toEqual({
      text: 'izņemt grāmatu no galda',
      highlight: 'galda',
      english: 'to take a book from the table',
    })
  })

  it('returns null for entries without Latvian examples', () => {
    expect(pickUsage({})).toBeNull()
    expect(pickUsage({ lv: [{ definitions: [{}] }] })).toBeNull()
  })
})

describe('parseEntry', () => {
  const sense = (id: string, gloss: string, label = '') =>
    `<div class="dict_Sense" id="${id}"><span class="dict_SenseNumber">1.</span>` +
    (label && `<span class="dict_Verbalization">${label}</span> `) +
    `<span class="dict_Gloss">${gloss}</span> </div>`
  const head =
    '<span class="sv_VR" data-test-id="entryNameTitle">māja<sup>1</sup></span>'

  it('reads the headword and the first three top-level senses with their labels', () => {
    const html = [
      head,
      sense('s1', 'Celtne &quot;dzīvošanai&quot;.'),
      sense('s1.1', 'Apakšnozīme.'),
      sense('s2', '<a href="/sēta:1">Sēta<sub>2</sub></a>.', 'apvidvārds'),
      sense('s3', 'Mājoklis.', 'forma: <span class="operator">vai</span> cita'),
      sense('s4', 'Ceturtā.'),
    ].join('')
    expect(parseEntry(html).description).toEqual({
      headword: 'māja',
      senses: [
        { gloss: 'Celtne "dzīvošanai".', label: null },
        { gloss: 'Sēta.', label: 'apvidvārds' },
        { gloss: 'Mājoklis.', label: 'forma: vai cita' },
      ],
    })
  })

  it('reads an entry with a single, unnumbered sense', () => {
    const html =
      head + '<div class="dict_Sense" id="s1"><span class="dict_Gloss">Saiklis.</span></div>'
    expect(parseEntry(html).description?.senses).toEqual([{ gloss: 'Saiklis.', label: null }])
  })

  it('points to the base word on the page of an inflected form', () => {
    const html = '<span>forma šķirklī </span><a href="/m%C4%81ja:1" style="x">māja</a>'
    expect(parseEntry(html)).toEqual({ description: null, baseForm: 'm%C4%81ja:1' })
  })
})
