import { currentInvoice, dueDate, type Bank } from './cycle.ts'
import { addMonths, dayLabel, monthLabel, type IsoDate, type Month } from './dates.ts'
import { formatCents, type Cents } from './money.ts'
import type { AccountRef } from './payments.ts'
import {
  firstInvoice,
  isPaid,
  occurrencesIn,
  remaining,
  type Occurrence,
  type Purchase,
  type Share,
} from './purchase.ts'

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

function tagOf(p: Purchase, occurrence: Occurrence): string {
  if (p.kind === 'installment') return `${occurrence.key}/${p.count}`
  if (p.kind === 'fixed') return 'Fixo'
  return ''
}

export function entriesIn(purchases: Purchase[], invoice: Month): Entry[] {
  const entries: Entry[] = []
  for (const p of purchases) {
    for (const occurrence of occurrencesIn(p, invoice)) {
      for (const share of occurrence.shares) {
        entries.push({
          purchaseId: p.id,
          key: occurrence.key,
          personId: share.personId,
          invoice,
          date: occurrence.date,
          name: occurrence.name,
          bankId: occurrence.bankId,
          tag: tagOf(p, occurrence),
          shared: occurrence.shares.length > 1,
          share,
        })
      }
    }
  }
  return entries
}

/** O que falta nas contas em aberto; nas pagas, o valor cheio. */
export function entryValue(e: Entry): Cents {
  if (isPaid(e.share)) return e.share.cents
  return remaining(e.share)
}

export function entriesTotal(entries: Entry[]): Cents {
  let total = 0
  for (const entry of entries) total += entryValue(entry)
  return total
}

function normalize(text: string) {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
}

export interface Filter {
  paid: boolean
  query?: string
  personId?: string
  bankId?: string
}

/** Filtra e ordena da data mais nova para a mais antiga. */
export function filterEntries(entries: Entry[], f: Filter): Entry[] {
  const query = normalize(f.query?.trim() ?? '')
  const found = entries.filter((e) => {
    if (isPaid(e.share) !== f.paid) return false
    if (f.personId && e.personId !== f.personId) return false
    if (f.bankId && e.bankId !== f.bankId) return false
    return normalize(e.name).includes(query)
  })
  return found.sort((a, b) => b.date.localeCompare(a.date))
}

/**
 * Contas em aberto cujo vencimento, no banco delas, já passou. Sem vencimento cadastrado,
 * atrasa quando a fatura fica anterior à atual.
 */
export function overdueEntries(purchases: Purchase[], banks: Bank[], today: IsoDate): Entry[] {
  if (purchases.length === 0) return []
  const current = currentInvoice(banks, today)

  function isLate(entry: Entry) {
    if (isPaid(entry.share)) return false
    const bank = banks.find((b) => b.id === entry.bankId)
    const due = bank ? dueDate(bank, entry.invoice) : null
    if (due === null) return entry.invoice < current
    return due < today
  }

  const first = purchases.map(firstInvoice).sort()[0]
  // Um banco de ciclo curto pode vencer uma fatura à frente da atual.
  const last = addMonths(current, 2)
  const late: Entry[] = []
  for (let month = first; month <= last; month = addMonths(month, 1)) {
    late.push(...entriesIn(purchases, month).filter(isLate))
  }
  return late
}

function chargeLine(entry: Entry) {
  let name = entry.name
  if (entry.tag) name += ` (${entry.tag})`
  return `• ${dayLabel(entry.date)} · ${name}: ${formatCents(remaining(entry.share))}`
}

/** Texto de cobrança de uma pessoa, para copiar ou mandar no WhatsApp. */
export function chargeText(person: string, invoice: Month, entries: Entry[], bank?: string): string {
  const open = entries.filter((e) => !isPaid(e.share)).sort((a, b) => a.date.localeCompare(b.date))
  let where = monthLabel(invoice)
  if (bank) where += ` (${bank})`
  return [
    `Oi, ${person}! Segue os valores em aberto na fatura de ${where}:`,
    '',
    ...open.map(chargeLine),
    '',
    `Total que falta: ${formatCents(entriesTotal(open))}`,
  ].join('\n')
}
