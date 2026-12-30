import { registerPlugin, type PluginListenerHandle } from '@capacitor/core'

type AppUpdaterPlugin = {
  /** Downloads the APK, replacing any earlier download. */
  download: (options: { url: string }) => Promise<void>
  /** Opens Android's installer for the downloaded APK. */
  install: () => Promise<void>
  addListener: (
    event: 'progress',
    listener: (event: { fraction: number }) => void,
  ) => Promise<PluginListenerHandle>
}

/** Implemented in android/app/src/main/java/com/latvio/app/AppUpdaterPlugin.java. */
export const AppUpdater = registerPlugin<AppUpdaterPlugin>('AppUpdater')
