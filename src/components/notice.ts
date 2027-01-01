import { create } from 'zustand'

/** Something that just happened and can be undone. */
export type Notice = { message: string; undo: () => void }

/** The last notice; a new one takes the place of the one on screen. */
export const useNotice = create<{ notice: Notice | null }>()(() => ({ notice: null }))

export function showNotice(message: string, undo: () => void) {
  useNotice.setState({ notice: { message, undo } })
}
