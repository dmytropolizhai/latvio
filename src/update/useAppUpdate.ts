import { Capacitor } from '@capacitor/core'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AppUpdater } from './appUpdater.ts'
import { findUpdate, type AppUpdate } from './findUpdate.ts'

const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000

export type AppUpdateState =
  | { status: 'none' }
  | { status: 'available'; update: AppUpdate }
  | { status: 'downloading'; update: AppUpdate; fraction: number }
  | { status: 'ready'; update: AppUpdate }
  | { status: 'failed'; update: AppUpdate }

/**
 * Looks for a new release when the app starts, and again when it returns to the
 * foreground after a while. A failed check stays silent and is repeated the
 * next time the app comes to the foreground.
 */
export function useAppUpdate() {
  const [state, setState] = useState<AppUpdateState>({ status: 'none' })
  const dismissedVersion = useRef<string | null>(null)

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return

    const controller = new AbortController()
    let nextCheckAt = 0

    async function check() {
      if (document.visibilityState !== 'visible' || Date.now() < nextCheckAt) return
      nextCheckAt = Date.now() + CHECK_INTERVAL_MS
      try {
        const update = await findUpdate(controller.signal)
        if (controller.signal.aborted) return
        if (!update || update.version === dismissedVersion.current) return
        // A download that is running or done is not thrown away.
        setState((current) =>
          current.status === 'downloading' || current.status === 'ready'
            ? current
            : { status: 'available', update },
        )
      } catch {
        nextCheckAt = 0
      }
    }

    void check()
    document.addEventListener('visibilitychange', check, { signal: controller.signal })
    return () => controller.abort()
  }, [])

  const install = useCallback(async (update: AppUpdate) => {
    try {
      await AppUpdater.install()
    } catch {
      setState({ status: 'failed', update })
    }
  }, [])

  const download = useCallback(
    async (update: AppUpdate) => {
      setState({ status: 'downloading', update, fraction: 0 })
      const progress = await AppUpdater.addListener('progress', ({ fraction }) =>
        setState({ status: 'downloading', update, fraction }),
      )
      try {
        await AppUpdater.download({ url: update.apkUrl })
      } catch {
        setState({ status: 'failed', update })
        return
      } finally {
        await progress.remove()
      }
      setState({ status: 'ready', update })
      await install(update)
    },
    [install],
  )

  /** Hides this version until the app is started again. */
  const dismiss = useCallback((update: AppUpdate) => {
    dismissedVersion.current = update.version
    setState({ status: 'none' })
  }, [])

  return { state, download, install, dismiss }
}
