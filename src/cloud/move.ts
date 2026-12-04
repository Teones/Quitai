import { initialData, type AppData } from '../data/appData.ts'

/** false para um app em que nada foi cadastrado. */
export function hasContent(data: AppData) {
  if (data.banks.length > 0 || data.purchases.length > 0) return true
  const fresh = initialData()
  return data.tolerance !== fresh.tolerance || canonical(data.people) !== canonical(fresh.people)
}

/** Texto igual para dados iguais, qualquer que seja a ordem dos campos. */
function canonical(value: unknown) {
  return JSON.stringify(value, (_, item) => {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) return item
    return Object.fromEntries(Object.entries(item).sort(([a], [b]) => a.localeCompare(b)))
  })
}

export function sameData(a: AppData, b: AppData) {
  const sorted = (data: AppData) => ({ ...data, purchases: [...data.purchases].sort((x, y) => x.id.localeCompare(y.id)) })
  return canonical(sorted(a)) === canonical(sorted(b))
}

/**
 * O que fazer com os dados do aparelho ao entrar na conta:
 * nada, conferir um envio que já chegou, oferecer o envio ou perguntar qual lado fica.
 */
export function moveCase(device: AppData, account: AppData) {
  if (!hasContent(device)) return 'nothing'
  if (sameData(device, account)) return 'sent'
  if (!hasContent(account)) return 'send'
  return 'choose'
}
