import { IonButton } from '@ionic/react'
import { useRef } from 'react'
import type { TargetLanguageCode } from '../domain/languages.ts'
import { normalizeWord } from '../lookup/text.ts'
import { Icon } from './Icon.tsx'
import { LanguageSelect } from './LanguageSelect.tsx'

type SearchFormProps = {
  query: string
  language: TargetLanguageCode
  isTranslating: boolean
  onQueryChange: (query: string) => void
  onLanguageChange: (language: TargetLanguageCode) => void
  /** Called with the word as `normalizeWord` leaves it, never empty. */
  onSubmit: (word: string) => void
}

export function SearchForm({
  query,
  language,
  isTranslating,
  onQueryChange,
  onLanguageChange,
  onSubmit,
}: SearchFormProps) {
  const input = useRef<HTMLInputElement>(null)
  const word = normalizeWord(query)
  const canSubmit = word !== '' && !isTranslating

  function submit() {
    if (!canSubmit) return
    input.current?.blur()
    onSubmit(word)
  }

  return (
    // A form, so the keyboard's search key submits on every platform.
    <form
      className="search"
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      <div className="word-field">
        <input
          ref={input}
          type="text"
          value={query}
          placeholder="Latvian word"
          aria-label="Latvian word"
          lang="lv"
          enterKeyHint="search"
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => onQueryChange(event.target.value)}
        />
        {query !== '' && (
          <button
            type="button"
            className="clear-word"
            aria-label="Clear the word"
            onClick={() => {
              onQueryChange('')
              input.current?.focus()
            }}
          >
            <Icon name="close" />
          </button>
        )}
      </div>
      <LanguageSelect value={language} onChange={onLanguageChange} />
      <IonButton
        className={isTranslating ? 'translate is-translating' : 'translate'}
        disabled={!canSubmit}
        onClick={submit}
      >
        {isTranslating ? 'Translating…' : 'Translate'}
      </IonButton>
    </form>
  )
}
