import {
  IonButton,
  IonCard,
  IonCardContent,
  IonCardHeader,
  IonCardTitle,
  IonProgressBar,
  IonText,
} from '@ionic/react'
import { useAppUpdate } from '../update/useAppUpdate.ts'

export function UpdateCard() {
  const { state, download, install, dismiss } = useAppUpdate()
  if (state.status === 'none') return null

  const { update } = state
  return (
    <IonCard>
      <IonCardHeader>
        <IonCardTitle>Latvio {update.version} is available</IonCardTitle>
      </IonCardHeader>
      <IonCardContent>
        {state.status === 'downloading' && (
          <IonProgressBar value={state.fraction} aria-label="Downloading the update" />
        )}

        {state.status === 'failed' && (
          <IonText color="danger">
            <p>The update couldn't be downloaded or opened. Check your connection and try again.</p>
          </IonText>
        )}

        {state.status === 'ready' && (
          <IonButton onClick={() => void install(update)}>Install</IonButton>
        )}

        {(state.status === 'available' || state.status === 'failed') && (
          <IonButton onClick={() => void download(update)}>
            {state.status === 'failed' ? 'Try again' : 'Update'}
          </IonButton>
        )}

        {state.status !== 'downloading' && (
          <IonButton fill="clear" onClick={() => dismiss(update)}>
            Later
          </IonButton>
        )}
      </IonCardContent>
    </IonCard>
  )
}
