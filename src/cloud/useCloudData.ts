import { useCallback, useEffect, useRef, useState } from 'react'
import type { AppData } from '../data/appData.ts'
import { diffData, hasChanges } from './cloudData.ts'
import { cloudStatus } from './cloudStatus.ts'
import type { CloudStore, OpenCloud } from './cloudStore.ts'
import { useOnline } from './useOnline.ts'

/** Os dados da conta: chegam da nuvem e cada mudança é gravada na hora. */
export function useCloudData(open: OpenCloud, userId: string) {
  const [data, setData] = useState<AppData | null>(null)
  const [store, setStore] = useState<CloudStore | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [needsNetwork, setNeedsNetwork] = useState(false)
  const [pending, setPending] = useState(false)
  const [writeFailed, setWriteFailed] = useState(false)
  const [lostServer, setLostServer] = useState(false)
  const [synced, setSynced] = useState(false)
  const online = useOnline()
  const current = useRef<AppData | null>(null)
  const reachedServer = useRef(false)
  const latest = useRef(0)

  const watchSending = useCallback((opened: CloudStore) => {
    latest.current += 1
    const turn = latest.current
    setPending(true)
    opened.waitUntilSent().then(
      () => turn === latest.current && setPending(false),
      () => {},
    )
  }, [])

  useEffect(() => {
    let active = true
    let stop: (() => void) | undefined
    open(userId).then(
      (opened) => {
        if (!active) return
        setStore(opened)
        // Pode haver o que enviar desde a última vez.
        watchSending(opened)
        stop = opened.subscribe(
          (snapshot) => {
            if (!snapshot.fromCache) {
              reachedServer.current = true
              setSynced(true)
            }
            setLostServer(snapshot.fromCache && reachedServer.current)
            if (snapshot.data) {
              current.current = snapshot.data
              setData(snapshot.data)
            }
            setNeedsNetwork(!current.current)
          },
          () => setLoadFailed(true),
        )
      },
      () => active && setLoadFailed(true),
    )
    return () => {
      active = false
      stop?.()
    }
  }, [open, userId, watchSending])

  /** A promessa devolvida termina quando o servidor confirma a gravação. */
  const update = useCallback(
    (change: (data: AppData) => AppData): Promise<void> => {
      if (!store || !current.current) return Promise.reject(new Error('A conta ainda não abriu'))
      const next = change(current.current)
      const changes = diffData(current.current, next)
      if (!hasChanges(changes)) return Promise.resolve()
      current.current = next
      setData(next)
      const written = store.write(changes)
      written.then(
        () => setWriteFailed(false),
        () => setWriteFailed(true),
      )
      watchSending(store)
      return written
    },
    [store, watchSending],
  )

  const status = cloudStatus({ failed: writeFailed, online: online && !lostServer, pending })
  return { data, update, status, store, synced, loadFailed, needsNetwork }
}
