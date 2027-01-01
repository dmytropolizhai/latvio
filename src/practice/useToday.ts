import { useEffect, useState } from 'react'
import { addDays, toDate, toDay, type Day } from './calendar.ts'

/** Today's date, also after midnight and after the app was left open in the background. */
export function useToday(): Day {
  const [today, setToday] = useState(() => toDay(new Date()))

  useEffect(() => {
    const update = () => setToday(toDay(new Date()))
    const midnight = toDate(addDays(today, 1))
    midnight.setHours(0, 0, 1)
    const timer = setTimeout(update, Math.max(1000, midnight.getTime() - Date.now()))
    // Timers stand still while the phone sleeps.
    document.addEventListener('visibilitychange', update)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', update)
    }
  }, [today])

  return today
}
