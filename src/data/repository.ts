import { DATA_VERSION, type AppData } from './appData.ts'

export interface Repository {
  /** null quando ainda não há nada guardado. */
  load(): Promise<AppData | null>
  save(data: AppData): Promise<void>
}

const STORE = 'app'
const KEY = 'data'

function open(name: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function run<T>(name: string, mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await open(name)
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction(STORE, mode)
      const request = action(transaction.objectStore(STORE))
      // Só vale como gravado quando a transação termina.
      transaction.oncomplete = () => resolve(request.result)
      transaction.onabort = () => reject(transaction.error)
    })
  } finally {
    db.close()
  }
}

/** Armazenamento no próprio aparelho. */
export function localRepository(name = 'quitai'): Repository {
  return {
    async load() {
      const data = await run<AppData | undefined>(name, 'readonly', (s) => s.get(KEY))
      if (data === undefined) return null
      // Dados de um formato desconhecido não podem ser sobrescritos.
      if (data.version !== DATA_VERSION) throw new Error(`Versão de dados desconhecida: ${data.version}`)
      return data
    },
    async save(data) {
      await run(name, 'readwrite', (s) => s.put(data, KEY))
    },
  }
}

/** Não grava nada: usado pelos dados de exemplo. */
export function memoryRepository(initial: AppData | null = null): Repository {
  let stored = initial
  return {
    load: async () => stored,
    save: async (data) => {
      stored = data
    },
  }
}
