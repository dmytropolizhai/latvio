import { describe, expect, it } from 'vitest'
import { EDGE_ROWS, FIGURE_SIZE, figureFor, STITCH, weave } from './pattern.ts'

const ROWS = EDGE_ROWS + FIGURE_SIZE + 1
const COLUMNS = FIGURE_SIZE + 1

function figureRows(letter: string): number[][] {
  const cloth = weave(letter, 1, ROWS)
  return Array.from({ length: COLUMNS }, (_, y) => {
    const start = (y + EDGE_ROWS) * COLUMNS
    return [...cloth.slice(start, start + COLUMNS)]
  })
}

describe('weave', () => {
  it('gives every letter its own figure', () => {
    const figures = [...'abcdefghijklmnopqrstuvwxyz'].map((letter) => weave(letter, 1, ROWS).join(''))
    expect(new Set(figures).size).toBe(26)
  })

  it('mirrors every figure on both axes', () => {
    for (const letter of 'abcdefghijklmnopqrstuvwxyzāčēģīķļņšūž') {
      const rows = figureRows(letter)
      expect(rows.map((row) => row.toReversed())).toEqual(rows)
      expect(rows.slice(0, FIGURE_SIZE + 1).toReversed()).toEqual(rows)
    }
  })

  it('marks letters with diacritics in gold, composed or not', () => {
    expect(figureFor('ā')?.marked).toBe(true)
    expect(figureFor('a')?.marked).toBe(false)
    expect(weave('ā', 1, ROWS)).toContain(STITCH.gold)
    expect(weave('a', 1, ROWS)).not.toContain(STITCH.gold)
    expect(weave('a\u0304b', 2, ROWS)).toEqual(weave('āb', 2, ROWS))
  })

  it('weaves plain cloth for empty text instead of failing', () => {
    expect(weave('', 2, ROWS)).toHaveLength((2 * FIGURE_SIZE + 1) * ROWS)
  })
})
