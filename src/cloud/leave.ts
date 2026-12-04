import type { CloudStore } from './cloudStore.ts'
import { markForErase } from './copyMarks.ts'

const SEND_LIMIT_MS = 4000

let leaving = false

/** true nesta aba enquanto ela mesma está saindo da conta. */
export function isLeaving() {
  return leaving
}

export function sentWithin(store: CloudStore, ms: number) {
  const limit = new Promise<boolean>((resolve) => setTimeout(() => resolve(false), ms))
  return Promise.race([store.waitUntilSent().then(() => true), limit])
}

async function leaveNow(store: CloudStore | null, signOut: () => Promise<void>) {
  leaving = true
  // Se apagar falhar agora, a anotação faz tentar de novo na próxima abertura.
  markForErase()
  await signOut()
  try {
    await store?.erase()
  } catch {
    // Fica para a próxima abertura.
  }
  location.reload()
}

/**
 * Sai sem deixar nada da conta no aparelho. Com alterações não enviadas, só sai se
 * `discardUnsent` disser que a pessoa aceitou perdê-las; senão devolve false.
 */
export async function leaveAccount(store: CloudStore, signOut: () => Promise<void>, discardUnsent = false) {
  if (!discardUnsent && !(await sentWithin(store, SEND_LIMIT_MS))) return false
  await leaveNow(store, signOut)
  return true
}

/** Para quando a conta nem chegou a abrir. */
export const abandonAccount = (signOut: () => Promise<void>) => leaveNow(null, signOut)
