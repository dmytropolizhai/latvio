import { IonItem, IonList, IonSelect, IonSelectOption } from '@ionic/react'
import {
  isTargetLanguageCode,
  TARGET_LANGUAGES,
  type TargetLanguageCode,
} from '../domain/languages.ts'

type LanguageSelectProps = {
  value: TargetLanguageCode
  onChange: (language: TargetLanguageCode) => void
}

export function LanguageSelect({ value, onChange }: LanguageSelectProps) {
  return (
    <IonList inset>
      <IonItem lines="none">
        <IonSelect
          label="Translate to"
          interface="popover"
          value={value}
          onIonChange={(event) => {
            if (isTargetLanguageCode(event.detail.value)) onChange(event.detail.value)
          }}
        >
          {TARGET_LANGUAGES.map((language) => (
            <IonSelectOption key={language.code} value={language.code}>
              {language.name}
            </IonSelectOption>
          ))}
        </IonSelect>
      </IonItem>
    </IonList>
  )
}
