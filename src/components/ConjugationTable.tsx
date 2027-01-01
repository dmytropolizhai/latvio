import { IonLabel, IonSegment, IonSegmentButton } from '@ionic/react'
import { Fragment, useState } from 'react'
import { findTenses } from '../lookup/conjugation.ts'
import type { Conjugation, ConjugationClass, Mood, Tense } from '../lookup/types.ts'

type Tab = Tense | 'other'

const TABS = [
  { value: 'present', label: 'Present' },
  { value: 'past', label: 'Past' },
  { value: 'future', label: 'Future' },
  { value: 'other', label: 'Other' },
] as const satisfies readonly { value: Tab; label: string }[]

const PERSON_ROWS = [
  { person: 'es', label: 'es' },
  { person: 'tu', label: 'tu' },
  { person: 'viņš', label: 'viņš, viņa' },
  { person: 'mēs', label: 'mēs' },
  { person: 'jūs', label: 'jūs' },
  { person: 'viņš', label: 'viņi, viņas' },
] as const

const MOOD_ROWS = [
  { mood: 'imperative', label: 'Command' },
  { mood: 'conditional', label: 'Would' },
  { mood: 'debitive', label: 'Must' },
  { mood: 'reported', label: 'Reported' },
] as const satisfies readonly { mood: Mood; label: string }[]

const CLASS_NAMES = {
  '1': '1st conjugation',
  '2': '2nd conjugation',
  '3': '3rd conjugation',
  irregular: 'irregular verb',
} as const satisfies Record<ConjugationClass, string>

type ConjugationTableProps = {
  conjugation: Conjugation
  /** The looked-up word: its tense is shown first and its form is marked. */
  word: string
}

function initialTab(conjugation: Conjugation, word: string, tenses: Tense[]): Tab {
  if (tenses.length > 0) return tenses[0]
  const isMoodForm = Object.values(conjugation.moods).some((forms) => forms.includes(word))
  return isMoodForm ? 'other' : 'present'
}

function Forms({ forms, word }: { forms: string[]; word: string }) {
  if (forms.length === 0) return '–'
  return forms.map((form, index) => (
    <Fragment key={form}>
      {index > 0 && ', '}
      {form === word ? <mark>{form}</mark> : form}
    </Fragment>
  ))
}

export function ConjugationTable({ conjugation, word }: ConjugationTableProps) {
  const tenses = findTenses(conjugation, word)
  const [tab, setTab] = useState(() => initialTab(conjugation, word, tenses))

  const rows =
    tab === 'other'
      ? MOOD_ROWS.map(({ mood, label }) => ({ label, lang: 'en', forms: conjugation.moods[mood] }))
      : PERSON_ROWS.map(({ person, label }) => ({
          label,
          lang: 'lv',
          forms: conjugation.tenses[tab][person],
        }))

  return (
    <section className="conjugation" aria-labelledby="conjugation-title">
      <h2 id="conjugation-title">
        Forms of <span lang="lv">{conjugation.infinitive}</span>
        {conjugation.class && <small>{CLASS_NAMES[conjugation.class]}</small>}
      </h2>
      {/* "iet" is the infinitive as well as the 3rd person, so there is no tense to name. */}
      {tenses.length > 0 && word !== conjugation.infinitive && (
        <p>
          As a form of <span lang="lv">{conjugation.infinitive}</span>,{' '}
          <span lang="lv">{word}</span> is {tenses.join(' or ')} tense.
        </p>
      )}
      <IonSegment
        scrollable
        value={tab}
        aria-label="Tense"
        onIonChange={(event) => {
          const next = TABS.find(({ value }) => value === event.detail.value)
          if (next) setTab(next.value)
        }}
      >
        {TABS.map(({ value, label }) => (
          <IonSegmentButton key={value} value={value}>
            <IonLabel>{label}</IonLabel>
          </IonSegmentButton>
        ))}
      </IonSegment>
      <table>
        <tbody>
          {rows.map(({ label, lang, forms }) => (
            <tr key={label}>
              <th scope="row" lang={lang}>
                {label}
              </th>
              <td lang="lv">
                <Forms forms={forms} word={word} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="note">Forms from Tēzaurs.lv (CC BY-SA 4.0)</p>
    </section>
  )
}
