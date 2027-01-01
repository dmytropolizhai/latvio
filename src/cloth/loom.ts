import { FIGURE_SIZE, STITCH, weave } from './pattern.ts'

const UNWOVEN = 3
/** How long one pass of the shuttle takes, and the whole cloth, in ms. */
const FIRST_WEAVE = { pass: 260, total: 1100 }
const REWEAVE = { pass: 170, total: 320 }

const FRINGE_HEIGHT = 40
const STITCHES_PER_TASSEL = 4

type Palette = { cloth: string; figure: string; gold: string }
type Pass = { row: number; start: number; woven: number }
type Tassel = { x: number; angle: number; velocity: number; gold: boolean }

/** Six across a phone, so most words fit on one line; larger figures on wider screens. */
function figuresAcross(width: number): number {
  return Math.round(2.7 + width / 125)
}

export type Loom = {
  weaveWord: (word: string) => void
  /** Sways the fringe; with `x`, only around that point. */
  brush: (strength: number, x?: number) => void
  destroy: () => void
}

function readPalette(element: Element): Palette {
  const style = getComputedStyle(element)
  const read = (name: string) => style.getPropertyValue(name).trim()
  return { cloth: read('--cloth'), figure: read('--cloth-figure'), gold: read('--cloth-gold') }
}

/**
 * Draws the cloth and its fringe. Animation frames run only while something
 * moves; a finished cloth with a settled fringe costs nothing.
 */
export function createLoom(
  host: HTMLElement,
  clothCanvas: HTMLCanvasElement,
  fringeCanvas: HTMLCanvasElement,
): Loom {
  const cloth = clothCanvas.getContext('2d')!
  const fringe = fringeCanvas.getContext('2d')!
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
  const darkMode = matchMedia('(prefers-color-scheme: dark)')

  let palette: Palette = { cloth: '', figure: '', gold: '' }
  let word = ''
  let width = 0
  let cell = 0
  let figures = 0
  let columns = 0
  let rows = 0
  let shown: Uint8Array = new Uint8Array(0)
  let target: Uint8Array = new Uint8Array(0)
  let passes: Pass[] = []
  let passDuration = FIRST_WEAVE.pass
  let tassels: Tassel[] = []
  let frame = 0
  let lastTime = 0

  function prepare(canvas: HTMLCanvasElement, context: CanvasRenderingContext2D, height: number) {
    const ratio = Math.min(devicePixelRatio, 3)
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    canvas.style.height = `${height}px`
    context.setTransform(ratio, 0, 0, ratio, 0, 0)
  }

  /** Whole device pixels, so neighbouring stitches leave no hairline between them. */
  function snap(value: number): number {
    const ratio = Math.min(devicePixelRatio, 3)
    return Math.round(value * ratio) / ratio
  }

  function drawRow(row: number, shuttle?: number) {
    const y = snap((rows - 1 - row) * cell)
    const height = snap((rows - row) * cell) - y
    const threads: Record<number, Path2D> = {
      [STITCH.figure]: new Path2D(),
      [STITCH.gold]: new Path2D(),
      [UNWOVEN]: new Path2D(),
    }
    cloth.clearRect(0, y, width, height)
    cloth.fillStyle = palette.cloth
    for (let column = 0; column < columns; column++) {
      const x = snap(column * cell)
      const stitch = shown[row * columns + column]!
      if (stitch !== UNWOVEN) cloth.fillRect(x, y, snap((column + 1) * cell) - x, height)
      if (stitch === UNWOVEN) threads[UNWOVEN]!.rect(x + cell * 0.4, y, cell * 0.2, height)
      else if (stitch !== STITCH.ground)
        threads[stitch]!.roundRect(x + cell * 0.06, y + cell * 0.1, cell * 0.88, cell * 0.8, cell * 0.22)
    }
    cloth.globalAlpha = 0.45
    cloth.fill(threads[UNWOVEN]!)
    cloth.globalAlpha = 1
    cloth.fillStyle = palette.figure
    cloth.fill(threads[STITCH.figure]!)
    cloth.fillStyle = palette.gold
    cloth.fill(threads[STITCH.gold]!)
    if (shuttle !== undefined) cloth.fillRect(shuttle * cell - cell, y + cell * 0.1, cell * 3, cell * 0.8)
  }

  function drawFringe() {
    fringe.clearRect(0, 0, width, FRINGE_HEIGHT)
    fringe.lineCap = 'round'
    fringe.lineWidth = Math.max(1.25, cell * 0.26)
    const spread = cell * STITCHES_PER_TASSEL * 0.36
    const knot = 9
    for (const tassel of tassels) {
      const sway = Math.sin(tassel.angle)
      const knotX = tassel.x + sway * knot
      fringe.strokeStyle = fringe.fillStyle = tassel.gold ? palette.gold : palette.cloth
      fringe.beginPath()
      for (const side of [-1, -0.33, 0.33, 1]) {
        fringe.moveTo(tassel.x + side * spread, 0)
        fringe.lineTo(knotX, knot)
        const length = FRINGE_HEIGHT - knot - 5 - Math.abs(side) * 2
        fringe.quadraticCurveTo(
          knotX + side * spread * 0.9 + sway * length * 0.35,
          knot + length * 0.5,
          knotX + side * spread * 0.75 + sway * length,
          knot + length * Math.cos(tassel.angle),
        )
      }
      fringe.stroke()
      fringe.beginPath()
      fringe.roundRect(knotX - cell * 0.4, knot - 2, cell * 0.8, 5, 2)
      fringe.fill()
    }
  }

  function drawAll() {
    for (let row = 0; row < rows; row++) drawRow(row)
    drawFringe()
  }

  function advanceWeave(now: number) {
    passes = passes.filter((pass) => {
      const progress = Math.min(1, (now - pass.start) / passDuration)
      if (progress <= 0) return true
      const reached = Math.round(progress * columns)
      const leftToRight = pass.row % 2 === 0
      for (let i = pass.woven; i < reached; i++) {
        const index = pass.row * columns + (leftToRight ? i : columns - 1 - i)
        shown[index] = target[index]!
      }
      pass.woven = reached
      const isDone = progress === 1
      drawRow(pass.row, isDone ? undefined : leftToRight ? reached : columns - reached)
      return !isDone
    })
  }

  /** Damped pendulums, each pulled a little by its neighbours. */
  function advanceFringe(seconds: number): boolean {
    let isMoving = false
    const angles = tassels.map((tassel) => tassel.angle)
    tassels.forEach((tassel, i) => {
      const pull = (angles[i - 1] ?? tassel.angle) + (angles[i + 1] ?? tassel.angle) - 2 * tassel.angle
      tassel.velocity += (-tassel.angle * 42 + pull * 30 - tassel.velocity * 2.6) * seconds
      tassel.angle += tassel.velocity * seconds
      if (Math.abs(tassel.velocity) > 0.012 || Math.abs(tassel.angle) > 0.004) isMoving = true
    })
    return isMoving
  }

  function tick(now: number) {
    const seconds = Math.min(0.032, (now - lastTime) / 1000)
    lastTime = now
    advanceWeave(now)
    const isSwaying = advanceFringe(seconds)
    drawFringe()
    frame = passes.length > 0 || isSwaying ? requestAnimationFrame(tick) : 0
  }

  function run() {
    if (frame) return
    lastTime = performance.now()
    frame = requestAnimationFrame(tick)
  }

  function brush(strength: number, x?: number) {
    if (reducedMotion.matches) return
    for (const tassel of tassels) {
      const reach = x === undefined ? 1 : Math.exp(-(((tassel.x - x) / 36) ** 2))
      tassel.velocity += strength * reach * (0.75 + Math.sin(tassel.x * 0.05) * 0.25)
    }
    run()
  }

  function startWeaving({ pass, total }: typeof REWEAVE) {
    if (reducedMotion.matches) {
      shown.set(target)
      drawAll()
      return
    }
    // Rows clipped away above the visible part change without animating.
    const visible = Math.min(rows, Math.ceil(host.clientHeight / cell) + 1)
    const now = performance.now()
    passDuration = pass
    passes = []
    for (let row = rows - 1; row >= 0; row--) {
      const start = row * columns
      const isChanged = target.subarray(start, start + columns).some((stitch, i) => stitch !== shown[start + i])
      if (row >= visible) {
        shown.set(target.subarray(start, start + columns), start)
        drawRow(row)
      } else if (isChanged) {
        passes.push({ row, start: now + ((visible - 1 - row) / visible) * total, woven: 0 })
      } else {
        drawRow(row)
      }
    }
    run()
  }

  function layout() {
    const nextWidth = host.clientWidth
    const neededHeight = host.parentElement?.clientHeight ?? host.clientHeight
    // The keyboard shrinks the screen; a taller cloth than needed is just clipped.
    if (nextWidth === 0 || (nextWidth === width && neededHeight <= rows * cell)) return

    const isFirst = width === 0
    // Not sooner: a page is built before it is put on screen, where the colours are defined.
    if (isFirst) palette = readPalette(host)
    width = nextWidth
    figures = figuresAcross(width)
    columns = figures * FIGURE_SIZE + 1
    cell = width / columns
    rows = Math.ceil(neededHeight / cell)
    host.style.setProperty('--stitch', `${cell}px`)

    target = weave(word, figures, rows)
    shown = isFirst ? new Uint8Array(target.length).fill(UNWOVEN) : target.slice()
    passes = []
    prepare(clothCanvas, cloth, rows * cell)
    prepare(fringeCanvas, fringe, FRINGE_HEIGHT)

    const count = Math.round(columns / STITCHES_PER_TASSEL)
    tassels = Array.from({ length: count }, (_, i) => ({
      x: ((i + 0.5) * width) / count,
      angle: 0,
      velocity: 0,
      gold: i % 8 === 4,
    }))
    drawAll()
    if (isFirst) {
      startWeaving(FIRST_WEAVE)
      brush(2.6)
    }
  }

  function recolour() {
    if (width === 0) return
    palette = readPalette(host)
    drawAll()
  }

  const observer = new ResizeObserver(layout)
  observer.observe(host)
  darkMode.addEventListener('change', recolour)

  return {
    weaveWord(next) {
      if (next === word) return
      word = next
      if (width === 0) return
      target = weave(word, figures, rows)
      startWeaving(REWEAVE)
      brush(0.9)
    },
    brush,
    destroy() {
      cancelAnimationFrame(frame)
      observer.disconnect()
      darkMode.removeEventListener('change', recolour)
    },
  }
}
