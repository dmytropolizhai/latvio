import { IonButton } from '@ionic/react'
import { useSpeech } from '../speech/useSpeech.ts'
import { Icon } from './Icon.tsx'

type SpeakButtonProps = {
  text: string
  /** What is read, for the button's accessible name. */
  what: 'word' | 'sentence'
}

export function SpeakButton({ text, what }: SpeakButtonProps) {
  const { state, speak, stop } = useSpeech()
  const isSpeaking = state === 'speaking'

  return (
    <>
      <IonButton
        className="text-button"
        fill="clear"
        aria-label={isSpeaking ? 'Stop reading' : `Listen to the ${what}`}
        onClick={() => (isSpeaking ? stop() : void speak(text))}
      >
        <Icon slot="start" name={isSpeaking ? 'stop' : 'play'} />
        {isSpeaking ? 'Stop' : 'Listen'}
      </IonButton>
      <div role="status">
        {state === 'no-voice' && (
          <p className="note">
            This device has no Latvian voice. Add one in Android settings, under Text-to-speech
            output.
          </p>
        )}
        {state === 'failed' && <p className="note">The {what} couldn't be read aloud.</p>}
      </div>
    </>
  )
}
