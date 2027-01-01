import { useIonRouter } from '@ionic/react'

/**
 * Opens a page, once: the second tap of a double tap lands before the new page
 * covers the old one, and would take a press of Back of its own to undo.
 */
export function useOpenPage(): ReturnType<typeof useIonRouter>['push'] {
  const router = useIonRouter()
  return (path, ...options) => {
    if (window.location.pathname !== path) router.push(path, ...options)
  }
}
