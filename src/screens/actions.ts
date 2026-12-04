import type { AppData } from '../data/appData.ts'
import { dayLabel } from '../domain/dates.ts'
import { formatCents, parseCents, type Cents } from '../domain/money.ts'
import { affectedPeople, removePurchase, type Payment, type Purchase, type Scope } from '../domain/purchase.ts'

export interface AbatePreview {
  /** null quando o valor não pode ser abatido. */
  cents: Cents | null
  message: string
}

export function abatePreview(text: string, left: Cents): AbatePreview {
  if (!text.trim()) return { cents: null, message: '' }
  const cents = parseCents(text)
  if (cents === null || cents === 0) return { cents: null, message: 'Valor inválido.' }
  if (cents > left) return { cents: null, message: `Passa do que falta (${formatCents(left)}).` }
  if (cents === left) return { cents, message: 'Vai quitar a compra.' }
  return { cents, message: `Vai faltar ${formatCents(left - cents)}` }
}

export function paymentLine(payment: Payment) {
  const line = `${dayLabel(payment.date)} · ${formatCents(payment.cents)}`
  if (payment.settled) return `${line} · quitou`
  return line
}

export function deletePurchase(purchases: Purchase[], purchaseId: string, key: string, scope: Scope): Purchase[] {
  const result: Purchase[] = []
  for (const purchase of purchases) {
    if (purchase.id !== purchaseId) {
      result.push(purchase)
      continue
    }
    const rest = removePurchase(purchase, key, scope)
    if (rest) result.push(rest)
  }
  return result
}

function joinNames(names: string[]) {
  if (names.length < 2) return names.join('')
  return `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`
}

/** Os nomes de quem perde alguma cobrança com a exclusão. */
export function affectedNames(data: AppData, purchase: Purchase, key: string, scope: Scope) {
  const names = affectedPeople(purchase, key, scope).map((id) => data.people.find((p) => p.id === id)?.name ?? '?')
  return joinNames(names)
}
