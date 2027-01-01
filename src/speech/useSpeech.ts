import { TextToSpeech } from '@capacitor-community/text-to-speech'
import { useCallback, useEffect, useRef, useState } from 'react'

const LATVIAN = 'lv-LV'

export type SpeechState = 'idle' | 'speaking' | 'no-voice' | 'failed'

/** Reads Latvian text aloud with the voice installed on the device. */
export function useSpeech() {
  const [state, setState] = useState<SpeechState>('idle')
  // Speech that was stopped may never settle, or settle after a new one started.
  const latest = useRef(0)

  const silence = useCallback(() => {
    latest.current += 1
    // Fails when the device has no speech engine; then there is nothing to stop.
    TextToSpeech.stop().catch(() => {})
  }, [])

  useEffect(() => silence, [silence])

  const stop = useCallback(() => {
    silence()
    setState('idle')
  }, [silence])

  const speak = useCallback(async (text: string) => {
    const id = ++latest.current
    const finish = (next: SpeechState) => {
      if (id === latest.current) setState(next)
    }

    setState('speaking')
    try {
      // Without this check a browser reads Latvian with a foreign voice.
      const { supported } = await TextToSpeech.isLanguageSupported({ lang: LATVIAN })
      if (id !== latest.current) return
      if (!supported) {
        finish('no-voice')
        return
      }
      await TextToSpeech.speak({ text, lang: LATVIAN })
      finish('idle')
    } catch {
      finish('failed')
    }
  }, [])

  return { state, speak, stop }
}
