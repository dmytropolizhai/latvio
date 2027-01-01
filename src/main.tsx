import { Capacitor, SystemBars, SystemBarsStyle, SystemBarType } from '@capacitor/core'
import { setupIonicReact } from '@ionic/react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'

import '@ionic/react/css/core.css'
import '@ionic/react/css/normalize.css'
import '@ionic/react/css/structure.css'
import '@ionic/react/css/typography.css'
import '@ionic/react/css/palettes/dark.system.css'

import '@fontsource-variable/geologica/wght.css'
/* Latvio's own colours, type and layout; must come after Ionic's. */
import './theme/theme.css'
import './theme/home.css'
import './theme/learning.css'
import './theme/lessons.css'

/* Material Design everywhere, so the browser preview matches Android. */
setupIonicReact({ mode: 'md' })

/* The header is dark red in both themes, so the status bar icons stay light. */
if (Capacitor.isNativePlatform()) {
  void SystemBars.setStyle({ style: SystemBarsStyle.Dark, bar: SystemBarType.StatusBar })
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
