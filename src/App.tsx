import { App as NativeApp } from '@capacitor/app'
import {
  IonApp,
  IonBadge,
  IonLabel,
  IonRouterOutlet,
  IonTabBar,
  IonTabButton,
  IonTabs,
  useIonRouter,
} from '@ionic/react'
import { IonReactRouter } from '@ionic/react-router'
import { Navigate, Route } from 'react-router-dom'
import { ErrorBoundary } from './components/ErrorBoundary.tsx'
import { Icon } from './components/Icon.tsx'
import { NoticeToast } from './components/NoticeToast.tsx'
import { countOf } from './components/wording.ts'
import { rootTab, tabPath } from './navigation/paths.ts'
import { PRIORITY, useBackButton } from './navigation/useBackButton.ts'
import { DictionaryPage } from './pages/DictionaryPage.tsx'
import { HomePage } from './pages/HomePage.tsx'
import { LessonPage } from './pages/LessonPage.tsx'
import { LookupPage } from './pages/LookupPage.tsx'
import { PracticePage } from './pages/PracticePage.tsx'
import { WordPage } from './pages/WordPage.tsx'
import { useDeck } from './practice/deck.ts'

const MAX_BADGE = 99

/** From a word or a lesson back to where it was opened, from a tab to Home, and from Home out of the app. */
function useAndroidBack() {
  const router = useIonRouter()
  useBackButton(PRIORITY.app, true, () => {
    const tab = rootTab(router.routeInfo.pathname)
    if (tab === null) router.goBack()
    else if (tab === 'home') void NativeApp.minimizeApp()
    else router.push(tabPath('home'), 'none', 'push')
  })
}

function Tabs() {
  useAndroidBack()
  const dueCount = useDeck().due.length

  return (
    <IonTabs>
      <IonRouterOutlet>
        <Route path="/home" element={<HomePage />} />
        <Route path="/home/lesson/:lessonId" element={<LessonPage />} />
        <Route path="/home/word/:language/:word" element={<WordPage tab="home" />} />
        <Route path="/lookup" element={<LookupPage />} />
        <Route path="/lookup/word/:language/:word" element={<WordPage tab="lookup" />} />
        <Route path="/dictionary" element={<DictionaryPage />} />
        <Route path="/dictionary/word/:language/:word" element={<WordPage tab="dictionary" />} />
        <Route path="/practice" element={<PracticePage />} />
        <Route path="/practice/word/:language/:word" element={<WordPage tab="practice" />} />
        <Route path="*" element={<Navigate to="/home" replace />} />
      </IonRouterOutlet>

      <IonTabBar slot="bottom" id="tabs">
        <IonTabButton tab="home" href={tabPath('home')}>
          <Icon name="home" />
          <IonLabel>Home</IonLabel>
        </IonTabButton>
        <IonTabButton tab="lookup" href={tabPath('lookup')}>
          <Icon name="search" />
          <IonLabel>Look up</IonLabel>
        </IonTabButton>
        <IonTabButton tab="dictionary" href={tabPath('dictionary')}>
          <Icon name="dictionary" />
          <IonLabel>Dictionary</IonLabel>
        </IonTabButton>
        <IonTabButton tab="practice" href={tabPath('practice')}>
          <Icon name="practice" />
          <IonLabel>Practice</IonLabel>
          {dueCount > 0 && (
            <IonBadge>
              <span aria-hidden="true">{dueCount > MAX_BADGE ? `${MAX_BADGE}+` : dueCount}</span>
              <span className="visually-hidden"> {countOf(dueCount, 'word')} to practice</span>
            </IonBadge>
          )}
        </IonTabButton>
      </IonTabBar>
    </IonTabs>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <IonApp>
        <IonReactRouter>
          <Tabs />
        </IonReactRouter>
        <NoticeToast />
      </IonApp>
    </ErrorBoundary>
  )
}
