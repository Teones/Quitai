// Anotações sobre a cópia da conta guardada no aparelho.
const ERASE = 'quitai.apagarCopia'
const OWNER = 'quitai.copiaDe'

export function markForErase() {
  localStorage.setItem(ERASE, 'sim')
}

export function hasPendingErase() {
  return localStorage.getItem(ERASE) !== null
}

/** A cópia não pode sobrar de quem pediu para sair, nem de outra conta. */
export function mustErase(userId: string) {
  const owner = localStorage.getItem(OWNER)
  return hasPendingErase() || (owner !== null && owner !== userId)
}

export function markOwner(userId: string) {
  localStorage.setItem(OWNER, userId)
}

export function clearMarks() {
  localStorage.removeItem(ERASE)
  localStorage.removeItem(OWNER)
}
