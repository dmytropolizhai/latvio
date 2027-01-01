import { IonSelect, IonSelectOption } from '@ionic/react'
import {
  isTargetLanguageCode,
  TARGET_LANGUAGES,
  type TargetLanguageCode,
} from '../domain/languages.ts'

type LanguageSelectProps = {
  value: TargetLanguageCode
  onChange: (language: TargetLanguageCode) => void
  /** In a toolbar there is no room for the label, so it is only read out. */
  isInToolbar?: boolean
}

export function LanguageSelect({ value, onChange, isInToolbar = false }: LanguageSelectProps) {
  return (
    <IonSelect
      className={isInToolbar ? 'toolbar-language' : 'language'}
      slot={isInToolbar ? 'end' : undefined}
      label={isInToolbar ? undefined : 'Translate to'}
      aria-label={isInToolbar ? 'Translations in' : undefined}
      labelPlacement="stacked"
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
  )
}
