import { currentInvoice, dueDate, type Bank } from './cycle.ts'
import { addMonths, dayLabel, monthLabel, type IsoDate, type Month } from './dates.ts'
import { formatCents, type Cents } from './money.ts'
import type { AccountRef } from './payments.ts'
import { firstInvoice, isPaid, occurrencesIn, remaining, type Purchase, type Share } from './purchase.ts'

/** Uma linha da fatura: a conta de uma pessoa. */
export interface Entry extends AccountRef {
  invoice: Month
  date: IsoDate
  name: string
  bankId: string
  /** "3/6", "Fixo" ou vazio. */
  tag: string
  shared: boolean
  share: Share
}

export function entriesIn(purchases: Purchase[], invoice: Month): Entry[] {
  return purchases.flatMap((p) =>
    occurrencesIn(p, invoice).flatMap((o) =>
      o.shares.map((share) => ({
        purchaseId: p.id,
        key: o.key,
        personId: share.personId,
        invoice,
        date: o.date,
        name: o.name,
        bankId: o.bankId,
        tag: p.kind === 'installment' ? `${o.key}/${p.count}` : p.kind === 'fixed' ? 'Fixo' : '',
        shared: o.shares.length > 1,
        share,
      })),
    ),
  )
}

/** O que falta nas contas em aberto; nas pagas, o valor cheio. */
export const entryValue = (e: Entry): Cents => (isPaid(e.share) ? e.share.cents : remaining(e.share))
export const entriesTotal = (entries: Entry[]): Cents => entries.reduce((sum, e) => sum + entryValue(e), 0)

const normalize = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()

export interface Filter {
  paid: boolean
  query?: string
  personId?: string
  bankId?: string
}

/** Filtra e ordena da data mais nova para a mais antiga. */
export function filterEntries(entries: Entry[], f: Filter): Entry[] {
  const query = normalize(f.query?.trim() ?? '')
  return entries
    .filter(
      (e) =>
        isPaid(e.share) === f.paid &&
        (!f.personId || e.personId === f.personId) &&
        (!f.bankId || e.bankId === f.bankId) &&
        normalize(e.name).includes(query),
    )
    .sort((a, b) => b.date.localeCompare(a.date))
}

/**
 * Contas em aberto cujo vencimento, no banco delas, já passou. Sem vencimento cadastrado,
 * atrasa quando a fatura fica anterior à atual.
 */
export function overdueEntries(purchases: Purchase[], banks: Bank[], today: IsoDate): Entry[] {
  if (purchases.length === 0) return []
  const current = currentInvoice(banks, today)
  const isLate = (e: Entry) => {
    const bank = banks.find((b) => b.id === e.bankId)
    const due = bank ? dueDate(bank, e.invoice) : null
    return due === null ? e.invoice < current : due < today
  }
  const first = purchases.map(firstInvoice).reduce((a, b) => (a < b ? a : b))
  // Um banco de ciclo curto pode vencer uma fatura à frente da atual.
  const last = addMonths(current, 2)
  const late: Entry[] = []
  for (let m = first; m <= last; m = addMonths(m, 1)) {
    late.push(...entriesIn(purchases, m).filter((e) => !isPaid(e.share) && isLate(e)))
  }
  return late
}

/** Texto de cobrança de uma pessoa, para copiar ou mandar no WhatsApp. */
export function chargeText(person: string, invoice: Month, entries: Entry[], bank?: string): string {
  const open = entries.filter((e) => !isPaid(e.share)).sort((a, b) => a.date.localeCompare(b.date))
  const lines = open.map(
    (e) => `• ${dayLabel(e.date)} · ${e.name}${e.tag ? ` (${e.tag})` : ''}: ${formatCents(remaining(e.share))}`,
  )
  return [
    `Oi, ${person}! Suas compras em aberto na fatura de ${monthLabel(invoice)}${bank ? ` (${bank})` : ''}:`,
    '',
    ...lines,
    '',
    `Total que falta: ${formatCents(entriesTotal(open))}`,
  ].join('\n')
}
