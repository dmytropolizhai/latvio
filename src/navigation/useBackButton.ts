import { useEffect, useEffectEvent } from 'react'

type BackButtonEvent = CustomEvent<{
  register: (priority: number, handler: (processNextHandler: () => void) => void) => void
}>

/** Above Ionic's own navigation (0) and below its popovers and dialogs (100). */
export const PRIORITY = { app: 1, page: 10 } as const

/** Takes over Android's back button or gesture while `isActive`. */
export function useBackButton(priority: number, isActive: boolean, onBack: () => void) {
  const handleBack = useEffectEvent(onBack)

  useEffect(() => {
    if (!isActive) return
    const listen = (event: Event) =>
      (event as BackButtonEvent).detail.register(priority, () => handleBack())
    document.addEventListener('ionBackButton', listen)
    return () => document.removeEventListener('ionBackButton', listen)
  }, [priority, isActive])
}
