import { useEffect, useState } from 'react'
import { toIsoDate } from '../domain/dates.ts'

/** Data de hoje, atualizada quando o app volta para a tela. */
export function useToday() {
  const [today, setToday] = useState(() => toIsoDate(new Date()))
  useEffect(() => {
    const refresh = () => setToday(toIsoDate(new Date()))
    const timer = setInterval(refresh, 60_000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  return today
}
