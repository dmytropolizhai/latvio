import { describe, expect, it } from 'vitest'
import { findTenses, parseConjugation } from './conjugation.ts'

// Tēzaurs' markup, including its missing </tr> tags.
const verb = (infinitive: string, grammar: string, rows: string, moods = '') =>
  `<div class="dict_Lexeme"><span class="sv_VR" style="x">${infinitive}</span> <span class="dict_Verbalization">${grammar}</span>` +
  '<div class="sub-morphology">Īstenības izteiksme:<table class="inflections"><thead><tr><th>Vsk.</th></tr></thead>' +
  `<tbody>${rows}</tbody></table></div>${moods}</div>`

const row = (person: number, cells: string[], attributes = '') =>
  `<tr><th scope="row">${person}.&nbsp;pers.</th>` +
  cells.map((cell) => `<td${attributes}>${cell}</td>`).join('')

const IET = verb(
  'iet',
  'nekārtns darbības vārds; intransitīvs',
  row(1, ['eju', 'ejam', 'gāju', 'gājām', 'iešu', 'iesim']) +
    row(2, ['ej', 'ejat', 'gāji', 'gājāt', 'iesi', 'iesiet, iesit']) +
    row(3, ['iet', 'gāja', 'ies'], ' colspan="2" style="text-align:center"'),
  '<div class="sub-morphology">Pavēles izteiksme: <span class="sub-text"><span class="inflection">ej</span> (vsk. 2. pers.), <span class="inflection">ejiet, eima<span class="dict_MorphoTable_usage"> (novecojis)</span>, eita<span class="dict_MorphoTable_usage"> (novecojis)</span></span>  (dsk. 2. pers.)</span></div>' +
    '<div class="sub-morphology">Atstāstījuma izteiksme: <span class="sub-text"><span class="inflection">ejot</span> (tag.), <span class="inflection">iešot</span> (nāk.)</span></div>' +
    '<div class="sub-morphology">Vēlējuma izteiksme: <span class="inflection">ietu</span></div>' +
    '<div class="sub-morphology">Vajadzības izteiksme: <span class="inflection">jāiet</span></div>',
)

const MAZGATIES = verb(
  'mazgāties',
  'atgriezenisks 2. konjugācijas darbības vārds',
  row(1, ['mazgājos', 'mazgājamies', 'mazgājos', 'mazgājāmies', 'mazgāšos', 'mazgāsimies']) +
    row(2, ['mazgājies', 'mazgājaties', 'mazgājies', 'mazgājāties', 'mazgāsies', 'mazgāsieties']) +
    row(3, ['mazgājas', 'mazgājās', 'mazgāsies'], ' colspan="2"'),
)

describe('parseConjugation', () => {
  it('reads tenses, moods and the class of a verb', () => {
    expect(parseConjugation(IET)).toEqual({
      infinitive: 'iet',
      class: 'irregular',
      tenses: {
        present: { es: ['eju'], tu: ['ej'], viņš: ['iet'], mēs: ['ejam'], jūs: ['ejat'] },
        past: { es: ['gāju'], tu: ['gāji'], viņš: ['gāja'], mēs: ['gājām'], jūs: ['gājāt'] },
        future: {
          es: ['iešu'],
          tu: ['iesi'],
          viņš: ['ies'],
          mēs: ['iesim'],
          jūs: ['iesiet', 'iesit'],
        },
      },
      moods: {
        imperative: ['ej', 'ejiet'],
        conditional: ['ietu'],
        debitive: ['jāiet'],
        reported: ['ejot', 'iešot'],
      },
    })
  })

  it('takes the first verb of an entry with several words', () => {
    const noun = '<div class="dict_Lexeme"><span class="sv_VR">gājiens</span><table></table></div>'
    const conjugation = parseConjugation(noun + MAZGATIES + IET)
    expect(conjugation?.infinitive).toBe('mazgāties')
    expect(conjugation?.class).toBe('2')
    expect(conjugation?.moods.imperative).toEqual([])
  })

  it('returns null for other words and for a table it does not understand', () => {
    expect(parseConjugation('<div class="dict_Lexeme"><table></table></div>')).toBeNull()
    expect(parseConjugation(verb('iet', '', row(1, ['eju'])))).toBeNull()
  })
})

describe('findTenses', () => {
  it('finds every tense a form can be in', () => {
    expect(findTenses(parseConjugation(IET)!, 'gāju')).toEqual(['past'])
    expect(findTenses(parseConjugation(IET)!, 'jāiet')).toEqual([])
    expect(findTenses(parseConjugation(MAZGATIES)!, 'mazgājos')).toEqual(['present', 'past'])
  })
})
