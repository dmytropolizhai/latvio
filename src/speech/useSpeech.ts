import { TextToSpeech } from '@capacitor-community/text-to-speech'
import { useIonViewWillLeave } from '@ionic/react'
import { useCallback, useEffect, useId } from 'react'
import { create } from 'zustand'

const LATVIAN = 'lv-LV'

export type SpeechState = 'idle' | 'speaking' | 'no-voice' | 'failed'

/** The device has one voice, so there is one state for all the buttons that use it. */
const useVoice = create<{ owner: string | null; state: SpeechState }>()(() => ({
  owner: null,
  state: 'idle',
}))

// Speech that was stopped may never settle, or settle after a new one started.
let latest = 0

const ENGINE_CHECKS = 4
const ENGINE_PAUSE_MS = 400

/**
 * Without this check a browser reads Latvian with a foreign voice. An engine that
 * is still starting supports nothing yet, so a "no" counts only when it stays.
 */
async function hasVoice(): Promise<boolean> {
  for (let check = 1; ; check++) {
    const { supported } = await TextToSpeech.isLanguageSupported({ lang: LATVIAN })
    if (supported || check === ENGINE_CHECKS) return supported
    await new Promise((resolve) => setTimeout(resolve, ENGINE_PAUSE_MS))
  }
}

function silence() {
  latest += 1
  useVoice.setState({ owner: null, state: 'idle' })
  // Fails when the device has no speech engine; then there is nothing to stop.
  TextToSpeech.stop().catch(() => {})
}

/** Reads Latvian text aloud with the voice installed on the device. */
export function useSpeech() {
  const owner = useId()
  const state = useVoice((voice) => (voice.owner === owner ? voice.state : 'idle'))

  const stop = useCallback(() => {
    if (useVoice.getState().owner === owner) silence()
  }, [owner])

  // Ionic keeps the page under the next one, and the other tabs, as they are.
  useIonViewWillLeave(stop, [stop])
  useEffect(() => stop, [stop])

  const speak = useCallback(
    async (text: string) => {
      if (useVoice.getState().state === 'speaking') silence()
      const id = ++latest
      const finish = (next: SpeechState) => {
        if (id === latest) useVoice.setState({ owner, state: next })
      }

      finish('speaking')
      try {
        const supported = await hasVoice()
        if (id !== latest) return
        if (!supported) {
          finish('no-voice')
          return
        }
        await TextToSpeech.speak({ text, lang: LATVIAN })
        finish('idle')
      } catch {
        finish('failed')
      }
    },
    [owner],
  )

  return { state, speak, stop }
}
