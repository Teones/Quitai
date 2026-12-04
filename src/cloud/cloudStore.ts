import type { AppData } from '../data/appData.ts'
import type { Changes } from './cloudData.ts'

export interface CloudSnapshot {
  /** null enquanto é preciso esperar o servidor. */
  data: AppData | null
  fromCache: boolean
}

export interface CloudStore {
  subscribe(onSnapshot: (snapshot: CloudSnapshot) => void, onError: () => void): () => void
  /** Grava na hora no aparelho; a promessa só termina quando o servidor responde. */
  write(changes: Changes): Promise<void>
  /** Termina quando não há mais nada por enviar. */
  waitUntilSent(): Promise<void>
  /** Apaga na nuvem tudo o que é da conta; precisa de internet. */
  deleteAll(): Promise<void>
  /** Fecha o banco e apaga a cópia da conta no aparelho. */
  erase(): Promise<void>
}

export type OpenCloud = (userId: string) => Promise<CloudStore>
