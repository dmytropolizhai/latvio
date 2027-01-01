import {
  IonButton,
  IonContent,
  IonHeader,
  IonInfiniteScroll,
  IonInfiniteScrollContent,
  IonItem,
  IonItemOption,
  IonItemOptions,
  IonItemSliding,
  IonLabel,
  IonList,
  IonPage,
  IonSegment,
  IonSegmentButton,
  IonTitle,
  IonToolbar,
} from '@ionic/react'
import { useMemo, useState } from 'react'
import { hasSeveralLanguages, viewDictionary, type DictionaryView } from '../components/dictionaryView.ts'
import { Icon } from '../components/Icon.tsx'
import { showNotice } from '../components/notice.ts'
import { Strength } from '../components/Strength.tsx'
import { countOf, STAGE_NAMES } from '../components/wording.ts'
import { WordRow } from '../components/WordRow.tsx'
import type { LookupResult } from '../lookup/types.ts'
import { tabPath, wordPath } from '../navigation/paths.ts'
import { useOpenPage } from '../navigation/useOpenPage.ts'
import { useDeck } from '../practice/deck.ts'
import { keyOf, useVocabularyStore } from '../store/vocabulary.ts'

/** Rows added each time the end of the list comes into view. */
const PAGE_SIZE = 50
const STAGES = ['all', 'new', 'learning', 'known'] as const

export function DictionaryPage() {
  const dictionary = useVocabularyStore((store) => store.dictionary)
  const reviews = useVocabularyStore((store) => store.reviews)
  const removeFromDictionary = useVocabularyStore((store) => store.removeFromDictionary)
  const restoreToDictionary = useVocabularyStore((store) => store.restoreToDictionary)
  const { stages } = useDeck()
  const openPage = useOpenPage()

  const [view, setView] = useState<DictionaryView>({ search: '', stage: 'all', order: 'newest' })
  const [shown, setShown] = useState(PAGE_SIZE)
  const entries = useMemo(
    () => viewDictionary(dictionary, reviews, view),
    [dictionary, reviews, view],
  )
  const isSearching = view.search.trim() !== ''
  const isLanguageShown = hasSeveralLanguages(dictionary)

  function changeView(change: Partial<DictionaryView>) {
    setView((current) => ({ ...current, ...change }))
    setShown(PAGE_SIZE)
  }

  function remove(entry: LookupResult) {
    const index = dictionary.indexOf(entry)
    removeFromDictionary(entry.word, entry.language)
    showNotice(`Removed “${entry.word}”`, () => restoreToDictionary(entry, index))
  }

  return (
    <IonPage>
      <IonHeader className="ion-no-border">
        <IonToolbar>
          <IonTitle role="heading" aria-level={1}>
            Dictionary
          </IonTitle>
        </IonToolbar>
      </IonHeader>

      <IonContent>
        <main className="column dictionary">
          {dictionary.length === 0 ? (
            <section className="empty">
              <h2>No words kept yet</h2>
              <p>
                The words of a finished lesson are kept here, and so is any word you look up and
                add. They stay on this phone and come back as flashcards.
              </p>
              <IonButton onClick={() => openPage(tabPath('home'), 'none')}>Start a lesson</IonButton>
              <IonButton fill="clear" onClick={() => openPage(tabPath('lookup'), 'none')}>
                Look up a word
              </IonButton>
            </section>
          ) : (
            <>
              <div className="filter-field">
                <Icon name="search" />
                <input
                  type="search"
                  value={view.search}
                  placeholder="Search your words"
                  aria-label="Search your words"
                  enterKeyHint="search"
                  autoCapitalize="off"
                  autoCorrect="off"
                  autoComplete="off"
                  spellCheck={false}
                  onChange={(event) => changeView({ search: event.target.value })}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') event.currentTarget.blur()
                  }}
                />
                {view.search !== '' && (
                  <button
                    type="button"
                    className="clear-word"
                    aria-label="Clear the search"
                    onClick={() => changeView({ search: '' })}
                  >
                    <Icon name="close" />
                  </button>
                )}
              </div>

              <IonSegment
                scrollable
                value={view.stage}
                aria-label="How well you know the words"
                onIonChange={(event) => {
                  const stage = STAGES.find((value) => value === event.detail.value)
                  if (stage) changeView({ stage })
                }}
              >
                {STAGES.map((stage) => (
                  <IonSegmentButton key={stage} value={stage}>
                    <IonLabel>{stage === 'all' ? 'All' : STAGE_NAMES[stage]}</IonLabel>
                  </IonSegmentButton>
                ))}
              </IonSegment>

              <div className="list-head">
                <p role="status">{countOf(entries.length, 'word')}</p>
                <IonButton
                  className="text-button"
                  fill="clear"
                  aria-label={
                    view.order === 'newest'
                      ? 'Newest first. Change to A to Z'
                      : 'A to Z. Change to newest first'
                  }
                  onClick={() =>
                    changeView({ order: view.order === 'newest' ? 'alphabet' : 'newest' })
                  }
                >
                  <Icon slot="start" name="sort" />
                  {view.order === 'newest' ? 'Newest first' : 'A to Z'}
                </IonButton>
              </div>

              {entries.length === 0 && isSearching && (
                <div className="hint">
                  <p>
                    {view.stage === 'all'
                      ? 'None of your words match this search.'
                      : `None of your ${view.stage} words match this search.`}
                  </p>
                  {view.stage !== 'all' && (
                    <IonButton
                      className="text-button"
                      fill="clear"
                      onClick={() => changeView({ stage: 'all' })}
                    >
                      Search all words
                    </IonButton>
                  )}
                </div>
              )}

              {entries.length === 0 && !isSearching && (
                <p className="hint">
                  {view.stage === 'new'
                      ? 'You have practiced every word at least once.'
                      : view.stage === 'known' && stages.learning + stages.new > 0
                        ? 'Words you still remember after three weeks appear here.'
                        : 'Words you are practicing appear here.'}
                </p>
              )}

              <IonList className="word-list" lines="none">
                {entries.slice(0, shown).map((entry) => (
                  <IonItemSliding key={keyOf(entry)}>
                    <IonItem>
                      <WordRow
                        entry={entry}
                        onSelect={() =>
                          openPage(wordPath('dictionary', entry.language, entry.word))
                        }
                      >
                        {isLanguageShown && entry.language.toUpperCase()}
                        <Strength review={reviews[keyOf(entry)]} />
                      </WordRow>
                    </IonItem>
                    <IonItemOptions side="end">
                      <IonItemOption color="danger" onClick={() => remove(entry)}>
                        Remove
                      </IonItemOption>
                    </IonItemOptions>
                  </IonItemSliding>
                ))}
              </IonList>

              <IonInfiniteScroll
                disabled={shown >= entries.length}
                onIonInfinite={(event) => {
                  setShown((count) => count + PAGE_SIZE)
                  void event.target.complete()
                }}
              >
                <IonInfiniteScrollContent />
              </IonInfiniteScroll>
            </>
          )}
        </main>
      </IonContent>
    </IonPage>
  )
}
