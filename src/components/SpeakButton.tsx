import { IonButton } from '@ionic/react'
import { useSpeech } from '../speech/useSpeech.ts'

export function SpeakButton({ text }: { text: string }) {
  const { state, speak, stop } = useSpeech()
  const isSpeaking = state === 'speaking'

  return (
    <>
      <IonButton
        className="text-button"
        fill="clear"
        onClick={() => (isSpeaking ? stop() : void speak(text))}
      >
        <svg slot="start" className="icon" viewBox="0 0 24 24" aria-hidden="true">
          {isSpeaking ? (
            <path d="M7 7h10v10H7z" />
          ) : (
            <path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11" />
          )}
        </svg>
        {isSpeaking ? 'Stop' : 'Listen'}
      </IonButton>
      <div role="status">
        {state === 'no-voice' && (
          <p className="note">
            This device has no Latvian voice. Add one in Android settings, under Text-to-speech
            output.
          </p>
        )}
        {state === 'failed' && <p className="note">The sentence couldn't be read aloud.</p>}
      </div>
    </>
  )
}
