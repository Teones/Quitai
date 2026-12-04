import { useCallback, useEffect, useState } from 'react'
import { initialData, type AppData } from '../data/appData.ts'
import type { Repository } from '../data/repository.ts'

/** Os dados "sem conta" que estão no aparelho. undefined carregando; null se não der para ler. */
export function useDeviceData(repository: Repository) {
  const [data, setData] = useState<AppData | null | undefined>(undefined)

  useEffect(() => {
    let active = true
    repository.load().then(
      (stored) => active && setData(stored ?? initialData()),
      () => active && setData(null),
    )
    return () => {
      active = false
    }
  }, [repository])

  const clear = useCallback(async () => {
    const empty = initialData()
    await repository.save(empty)
    setData(empty)
  }, [repository])

  return { data, clear }
}
