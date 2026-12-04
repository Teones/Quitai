import { useCallback, useEffect, useRef, useState } from 'react'
import { initialData, type AppData } from './appData.ts'
import type { Repository } from './repository.ts'

export type SaveStatus = 'saved' | 'saving' | 'error'

/** Carrega os dados e grava sozinho a cada mudança. */
export function useAppData(repository: Repository) {
  const [data, setData] = useState<AppData | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [status, setStatus] = useState<SaveStatus>('saved')
  const persisted = useRef<AppData | null>(null)
  const queue = useRef(Promise.resolve())
  const latest = useRef(0)

  useEffect(() => {
    let active = true
    repository.load().then(
      (stored) => {
        if (!active) return
        const next = stored ?? initialData()
        persisted.current = next
        setData(next)
      },
      () => active && setLoadFailed(true),
    )
    return () => {
      active = false
    }
  }, [repository])

  useEffect(() => {
    if (!data || data === persisted.current) return
    persisted.current = data
    latest.current += 1
    const turn = latest.current
    setStatus('saving')

    async function save(previous: Promise<void>, toSave: AppData) {
      await previous
      let result: SaveStatus = 'saved'
      try {
        await repository.save(toSave)
      } catch {
        result = 'error'
      }
      // Só a gravação mais recente muda o aviso.
      if (turn === latest.current) setStatus(result)
    }

    // Em fila, para uma gravação antiga nunca passar por cima de uma nova.
    queue.current = save(queue.current, data)
  }, [data, repository])

  const update = useCallback((change: (data: AppData) => AppData) => setData((d) => d && change(d)), [])

  return { data, update, status, loadFailed }
}
