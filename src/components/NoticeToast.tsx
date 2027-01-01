import { IonToast, useIonToast } from '@ionic/react'
import { useEffect, useRef } from 'react'
import { useStorageFailure } from '../store/safeStorage.ts'
import { useNotice } from './notice.ts'

/** Messages of the whole app, shown just above the tabs. */
export function NoticeToast() {
  const notice = useNotice((state) => state.notice)
  const hasStorageFailed = useStorageFailure((state) => state.hasFailed)
  const [present, dismiss] = useIonToast()
  // One after the other: presenting does nothing while the last one is still leaving.
  const queue = useRef(Promise.resolve())

  useEffect(() => {
    if (!notice) return
    queue.current = queue.current
      .then(dismiss)
      .then(() =>
        present({
          message: notice.message,
          duration: 5000,
          position: 'bottom',
          // Ionic hides the tabs while the keyboard is open.
          positionAnchor: document.getElementById('tabs')?.offsetHeight ? 'tabs' : undefined,
          buttons: [{ text: 'Undo', handler: notice.undo }],
        }),
      )
      .catch(() => {})
  }, [notice, present, dismiss])

  return (
    <IonToast
      isOpen={hasStorageFailed}
      message="The storage is full. New words and answers are lost when Latvio closes: free up some space or remove words."
      position="top"
      buttons={[{ text: 'OK', role: 'cancel' }]}
    />
  )
}
