import {
  clearIndexedDbPersistence,
  collection,
  connectFirestoreEmulator,
  deleteDoc,
  doc,
  getDocsFromServer,
  initializeFirestore,
  onSnapshot,
  persistentLocalCache,
  persistentMultipleTabManager,
  terminate,
  waitForPendingWrites,
  writeBatch,
  type Firestore,
  type WriteBatch,
} from 'firebase/firestore'
import { getFirebaseApp } from '../account/firebaseApp.ts'
import type { Purchase } from '../domain/purchase.ts'
import { readData, type Changes, type CloudSettings } from './cloudData.ts'
import type { CloudStore } from './cloudStore.ts'
import { clearMarks, markOwner, mustErase } from './copyMarks.ts'

/** Gravações por lote, abaixo do limite do Firestore. */
const BATCH_SIZE = 400

function createDatabase() {
  const db = initializeFirestore(getFirebaseApp(), {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    ignoreUndefinedProperties: true,
  })
  // Só em desenvolvimento: permite testar no emulador.
  const emulator = import.meta.env.VITE_FIRESTORE_EMULATOR
  if (import.meta.env.DEV && emulator) {
    const [host, port] = emulator.split(':')
    connectFirestoreEmulator(db, host, Number(port))
  }
  return db
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

async function erase(db: Firestore) {
  await terminate(db)
  // Outra aba pode demorar um instante para soltar a cópia.
  for (let attempt = 1; ; attempt++) {
    try {
      await clearIndexedDbPersistence(db)
      break
    } catch (error) {
      if (attempt === 6) throw error
      await wait(500)
    }
  }
  clearMarks()
}

/** Apaga uma cópia que ficou de uma saída anterior. */
export async function eraseLeftover() {
  await erase(createDatabase())
}

function write(db: Firestore, userId: string, changes: Changes): Promise<void> {
  const operations: ((batch: WriteBatch) => void)[] = []
  const { settings, put, remove } = changes
  if (settings) operations.push((batch) => batch.set(doc(db, 'users', userId), settings))
  for (const purchase of put) {
    operations.push((batch) => batch.set(doc(db, 'users', userId, 'purchases', purchase.id), purchase))
  }
  for (const id of remove) {
    operations.push((batch) => batch.delete(doc(db, 'users', userId, 'purchases', id)))
  }

  const commits: Promise<void>[] = []
  for (let start = 0; start < operations.length; start += BATCH_SIZE) {
    const batch = writeBatch(db)
    for (const add of operations.slice(start, start + BATCH_SIZE)) add(batch)
    commits.push(batch.commit())
  }
  return Promise.all(commits).then(() => undefined)
}

async function deleteAll(db: Firestore, userId: string) {
  // A lista vem do servidor: a cópia no aparelho pode estar incompleta.
  const purchases = await getDocsFromServer(collection(db, 'users', userId, 'purchases'))
  const remove = purchases.docs.map((d) => d.id)
  await write(db, userId, { settings: null, put: [], remove })
  await deleteDoc(doc(db, 'users', userId))
}

function createStore(db: Firestore, userId: string): CloudStore {
  return {
    subscribe(onData, onError) {
      let settings: { value: CloudSettings | null; fromCache: boolean } | null = null
      let purchases: { list: Purchase[]; fromCache: boolean } | null = null

      function emit() {
        if (!settings || !purchases) return
        const fromCache = settings.fromCache || purchases.fromCache
        try {
          onData({ data: readData({ settings: settings.value, purchases: purchases.list, fromCache }), fromCache })
        } catch {
          onError()
        }
      }

      const options = { includeMetadataChanges: true }
      const stopSettings = onSnapshot(
        doc(db, 'users', userId),
        options,
        (snapshot) => {
          const value = snapshot.exists() ? (snapshot.data() as CloudSettings) : null
          settings = { value, fromCache: snapshot.metadata.fromCache }
          emit()
        },
        onError,
      )
      const stopPurchases = onSnapshot(
        collection(db, 'users', userId, 'purchases'),
        options,
        (snapshot) => {
          purchases = { list: snapshot.docs.map((d) => d.data() as Purchase), fromCache: snapshot.metadata.fromCache }
          emit()
        },
        onError,
      )
      return () => {
        stopSettings()
        stopPurchases()
      }
    },
    write: (changes) => write(db, userId, changes),
    waitUntilSent: () => waitForPendingWrites(db),
    deleteAll: () => deleteAll(db, userId),
    erase: () => erase(db),
  }
}

let opened: { userId: string; store: Promise<CloudStore> } | null = null

export function openStore(userId: string): Promise<CloudStore> {
  if (opened?.userId === userId) return opened.store

  async function open() {
    let db = createDatabase()
    if (mustErase(userId)) {
      await erase(db)
      db = createDatabase()
    }
    markOwner(userId)
    return createStore(db, userId)
  }

  opened = { userId, store: open() }
  return opened.store
}
