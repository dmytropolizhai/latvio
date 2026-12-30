/**
 * Turns a word into a woven pattern: every letter is one figure, built from
 * the stepped diamonds and crosses of Latvian belts.
 *
 * Each figure mirrors on both axes. Keep it that way: rotational figures from
 * the same folk tradition can read as a swastika.
 */

export const STITCH = { ground: 0, figure: 1, gold: 2 } as const
export type Stitch = (typeof STITCH)[keyof typeof STITCH]

/** Stitches from the centre of one figure to the centre of the next. */
export const FIGURE_SIZE = 16
const HALF = FIGURE_SIZE / 2

/** Rows of the zigzag edge under the lowest line of figures. */
export const EDGE_ROWS = 7

const ALPHABET = 'abcdefghijklmnopqrstuvwxyz'
/** Distances from the centre that are filled in; combined with LINES. */
const RINGS = [[0, 3, 4], [4], [0, 1, 4, 5], [1, 2], [2, 5], [0, 2, 4], [0, 1, 2, 3], [3], [1, 4]]
const LINES = [
  () => false,
  (x: number, y: number) => x === 0 || y === 0,
  (x: number, y: number) => x === y,
]

export type Figure = { rings: readonly number[]; line: (x: number, y: number) => boolean; marked: boolean }

/** `ā` is woven as `a` with a gold centre. Null for spaces and punctuation. */
export function figureFor(letter: string): Figure | null {
  const [base = '', ...marks] = letter.toLocaleLowerCase('lv').normalize('NFD')
  const index = ALPHABET.indexOf(base)
  if (!base || index === -1) return null
  return {
    rings: RINGS[index % RINGS.length]!,
    line: LINES[Math.floor(index / RINGS.length)]!,
    marked: marks.length > 0,
  }
}

/** `x` and `y` are distances from the centre of the figure, 0 to HALF. */
function stitchInFigure(figure: Figure | null, x: number, y: number): Stitch {
  const distance = x + y
  const corner = 2 * HALF - distance
  if (corner <= 1 || corner === 3) return STITCH.figure
  if (!figure) return STITCH.ground
  if (distance === HALF || distance === HALF - 1) return STITCH.figure
  if (distance > 5) return STITCH.ground
  if (figure.marked && distance <= 2) return STITCH.gold
  return figure.rings.includes(distance) !== figure.line(x, y) ? STITCH.figure : STITCH.ground
}

function stitchInEdge(row: number, column: number): Stitch {
  const tooth = Math.abs((column % 4) - 2)
  if (row === 1 || row === 6) return STITCH.figure
  if (row === 3) return tooth > 0 ? STITCH.figure : STITCH.ground
  if (row === 4) return tooth === 2 ? STITCH.figure : STITCH.ground
  return STITCH.ground
}

/**
 * Weaves `text` into rows of stitches, lowest row first. The lowest line of
 * figures starts with the first letter; the lines above continue the text.
 */
export function weave(text: string, figuresPerLine: number, rows: number): Uint8Array {
  const columns = figuresPerLine * FIGURE_SIZE + 1
  const letters = [...text.normalize('NFC')].map(figureFor)
  const stitches = new Uint8Array(columns * rows)

  for (let row = 0; row < rows; row++) {
    const y = row - EDGE_ROWS
    const line = Math.floor(y / FIGURE_SIZE)
    for (let column = 0; column < columns; column++) {
      let stitch: Stitch
      if (y < 0) {
        stitch = stitchInEdge(row, column)
      } else {
        const position = Math.min(Math.floor(column / FIGURE_SIZE), figuresPerLine - 1)
        const letter = letters[(line * figuresPerLine + position) % letters.length] ?? null
        stitch = stitchInFigure(
          letter,
          Math.abs(column - position * FIGURE_SIZE - HALF),
          Math.abs(y - line * FIGURE_SIZE - HALF),
        )
      }
      stitches[row * columns + column] = stitch
    }
  }
  return stitches
}
