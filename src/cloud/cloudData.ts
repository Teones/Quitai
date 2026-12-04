import { DATA_VERSION, initialData, type AppData } from '../data/appData.ts'
import type { Purchase } from '../domain/purchase.ts'

/** O que fica no documento do usuário; cada compra tem o próprio documento. */
export type CloudSettings = Omit<AppData, 'purchases'>

export interface Changes {
  /** null quando pessoas, bancos e tolerância não mudaram. */
  settings: CloudSettings | null
  put: Purchase[]
  remove: string[]
}

function settingsOf({ version, people, banks, tolerance }: AppData): CloudSettings {
  return { version, people, banks, tolerance }
}

export function diffData(before: AppData, after: AppData): Changes {
  const settings = settingsOf(after)
  const sameSettings = JSON.stringify(settingsOf(before)) === JSON.stringify(settings)
  const old = new Map(before.purchases.map((p) => [p.id, p]))
  const put = after.purchases.filter((p) => old.get(p.id) !== p)
  const kept = new Set(after.purchases.map((p) => p.id))
  const remove = before.purchases.filter((p) => !kept.has(p.id)).map((p) => p.id)
  return { settings: sameSettings ? null : settings, put, remove }
}

export function hasChanges(changes: Changes) {
  return changes.settings !== null || changes.put.length > 0 || changes.remove.length > 0
}

export interface CloudRead {
  /** null quando o documento do usuário não existe. */
  settings: CloudSettings | null
  purchases: Purchase[]
  /** true enquanto a resposta vem só da cópia no aparelho. */
  fromCache: boolean
}

/**
 * Monta os dados do app. Devolve null quando ainda não dá para confiar no que há:
 * uma cópia vazia, sem resposta do servidor, não quer dizer conta vazia.
 */
export function readData({ settings, purchases, fromCache }: CloudRead): AppData | null {
  if (!settings) {
    if (fromCache) return null
    return { ...initialData(), purchases }
  }
  if (settings.version !== DATA_VERSION) throw new Error(`Versão de dados desconhecida: ${settings.version}`)
  return { ...settings, purchases }
}
