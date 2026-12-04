import type { AppData } from '../data/appData.ts'
import type { Month } from '../domain/dates.ts'
import { chargeText, entriesIn, filterEntries } from '../domain/invoice.ts'

export interface Charge {
  personName: string
  text: string
}

/** Cobrança da pessoa filtrada; null se não há ninguém filtrado ou nada em aberto. */
export function chargeFor(data: AppData, month: Month, personId: string, bankId: string): Charge | null {
  const person = data.people.find((p) => p.id === personId)
  if (!person) return null
  // A busca e a aba não mudam o que é cobrado.
  const open = filterEntries(entriesIn(data.purchases, month), { paid: false, personId, bankId })
  if (open.length === 0) return null
  const bank = data.banks.find((b) => b.id === bankId)
  return { personName: person.name, text: chargeText(person.name, month, open, bank?.name) }
}

export function whatsappLink(text: string) {
  return `https://wa.me/?text=${encodeURIComponent(text)}`
}
