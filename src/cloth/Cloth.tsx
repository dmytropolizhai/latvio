import { useEffect, useRef, type PointerEvent } from 'react'
import { createLoom, type Loom } from './loom.ts'

type ClothProps = {
  /** The word to weave, one figure per letter. */
  word: string
  size: 'tall' | 'medium' | 'line'
  isWeaving: boolean
}

/** Decorative: everything it shows is also on screen as text. */
export function Cloth({ word, size, isWeaving }: ClothProps) {
  const host = useRef<HTMLDivElement>(null)
  const clothCanvas = useRef<HTMLCanvasElement>(null)
  const fringeCanvas = useRef<HTMLCanvasElement>(null)
  const loom = useRef<Loom | null>(null)

  useEffect(() => {
    loom.current = createLoom(host.current!, clothCanvas.current!, fringeCanvas.current!)
    return () => loom.current?.destroy()
  }, [])

  useEffect(() => loom.current?.weaveWord(word), [word])
  useEffect(() => loom.current?.brush(1.8), [size])

  function brushFringe(event: PointerEvent) {
    const { left } = event.currentTarget.getBoundingClientRect()
    loom.current?.brush(event.movementX * 0.12, event.clientX - left)
  }

  return (
    <div
      ref={host}
      className={`cloth cloth-${size}`}
      aria-hidden="true"
      onPointerMove={brushFringe}
    >
      <div className="cloth-window">
        <canvas ref={clothCanvas} />
        {isWeaving && <span className="shuttle" />}
      </div>
      <canvas ref={fringeCanvas} className="fringe" />
    </div>
  )
}
