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

/** Sai sem deixar nada da conta no aparelho. Devolve o motivo quando não pode sair. */
export async function leaveAccount(store: CloudStore, signOut: () => Promise<void>) {
  if (!(await sentWithin(store, SEND_LIMIT_MS))) {
    return 'Há alterações ainda não enviadas. Conecte à internet e espere "Salvo na nuvem" para sair.'
  }
  await leaveNow(store, signOut)
  return ''
}

/** Para quando a conta nem chegou a abrir. */
export const abandonAccount = (signOut: () => Promise<void>) => leaveNow(null, signOut)
