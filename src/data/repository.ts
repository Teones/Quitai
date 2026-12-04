import { DATA_VERSION, type AppData } from './appData.ts'

export interface Repository {
  /** null quando ainda não há nada guardado. */
  load(): Promise<AppData | null>
  save(data: AppData): Promise<void>
}

const STORE = 'app'
const KEY = 'data'

function openDatabase(name: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function read(name: string): Promise<AppData | undefined> {
  const database = await openDatabase(name)
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE, 'readonly')
    const request = transaction.objectStore(STORE).get(KEY)
    transaction.oncomplete = () => resolve(request.result)
    transaction.onabort = () => reject(transaction.error)
    database.close()
  })
}

async function write(name: string, data: AppData): Promise<void> {
  const database = await openDatabase(name)
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE, 'readwrite')
    transaction.objectStore(STORE).put(data, KEY)
    // Só vale como gravado quando a transação termina.
    transaction.oncomplete = () => resolve()
    transaction.onabort = () => reject(transaction.error)
    // O banco só fecha de fato depois que a transação acaba.
    database.close()
  })
}

/** Armazenamento no próprio aparelho. */
export function localRepository(name = 'quitai'): Repository {
  return {
    async load() {
      const data = await read(name)
      if (data === undefined) return null
      // Dados de um formato desconhecido não podem ser sobrescritos.
      if (data.version !== DATA_VERSION) throw new Error(`Versão de dados desconhecida: ${data.version}`)
      return data
    },
    save: (data) => write(name, data),
  }
}

/** Não grava nada: usado pelos dados de exemplo. */
export function memoryRepository(initial: AppData | null = null): Repository {
  let stored = initial
  return {
    async load() {
      return stored
    },
    async save(data) {
      stored = data
    },
  }
}
