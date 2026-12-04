import type { AppData } from '../data/appData.ts'
import { dayLabel, type Month } from '../domain/dates.ts'
import { entriesIn, entryValue, filterEntries, type Entry } from '../domain/invoice.ts'
import { formatCents, parseCents, type Cents } from '../domain/money.ts'
import { suggestPayments, type Suggestion } from '../domain/suggest.ts'

export type Option = Suggestion<Entry>

/** Combinações das contas em aberto de uma pessoa nesta fatura. */
export function suggestFor(data: AppData, month: Month, personId: string, available: Cents): Option[] {
  const open = filterEntries(entriesIn(data.purchases, month), { paid: false, personId })
  return suggestPayments(open, entryValue, available, data.tolerance)
}

export function simulateMessage(personName: string, text: string, options: Option[] | null) {
  if (text.trim() && !parseCents(text)) return 'Valor inválido.'
  if (options === null) return `Só entram as compras de ${personName} nesta fatura.`
  if (options.length === 0) return 'Nenhuma combinação. Pra pagar parte, use "Abater parte".'
  return 'Toque na seta para ver as compras.'
}

export function optionInfo(option: Option, available: Cents) {
  const count = `${option.items.length} compra(s)`
  if (option.sum <= available) return `${count} · sobra ${formatCents(available - option.sum)}`
  return `${count} · passa ${formatCents(option.sum - available)}`
}

export function optionLine(entry: Entry) {
  return `${dayLabel(entry.date)} · ${entry.name}`
}
