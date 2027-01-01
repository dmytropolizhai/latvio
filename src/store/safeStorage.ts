import { create } from 'zustand'
import type { StateStorage } from 'zustand/middleware'

/** True while the last change could not be written to the device. */
export const useStorageFailure = create<{ hasFailed: boolean }>()(() => ({ hasFailed: false }))

/**
 * `localStorage`, except that a full disk doesn't throw into whatever the user
 * was doing. The app goes on with what it has in memory and says so.
 */
export const safeStorage: StateStorage = {
  getItem: (name) => window.localStorage.getItem(name),
  setItem: (name, value) => {
    let hasFailed = false
    try {
      window.localStorage.setItem(name, value)
    } catch {
      hasFailed = true
    }
    if (useStorageFailure.getState().hasFailed !== hasFailed) {
      useStorageFailure.setState({ hasFailed })
    }
  },
  removeItem: (name) => window.localStorage.removeItem(name),
}
