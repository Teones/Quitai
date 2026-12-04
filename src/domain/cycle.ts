import { addMonths, dateInMonth, monthOf, nextWeekday, type IsoDate, type Month } from './dates.ts'

export interface Cycle {
  closingDay: number
  dueDay: number
  /** Fechamento em fim de semana passa para o próximo dia útil. */
  shiftClosing: boolean
  /** Vencimento em fim de semana passa para a segunda. */
  shiftDue: boolean
}

export interface Bank {
  id: string
  name: string
  color: string
  /** Sem ciclo cadastrado, a compra fica no mês da data. */
  cycle?: Cycle
  /** Correções de um mês específico, que valem sobre o ciclo. */
  overrides?: Record<Month, { closing?: IsoDate; due?: IsoDate }>
}

export function closingDate(bank: Bank, invoice: Month): IsoDate | null {
  const fixed = bank.overrides?.[invoice]?.closing
  if (fixed) return fixed
  if (!bank.cycle) return null
  const date = dateInMonth(invoice, bank.cycle.closingDay)
  return bank.cycle.shiftClosing ? nextWeekday(date) : date
}

export function dueDate(bank: Bank, invoice: Month): IsoDate | null {
  const fixed = bank.overrides?.[invoice]?.due
  if (fixed) return fixed
  if (!bank.cycle) return null
  const { closingDay, dueDay, shiftDue } = bank.cycle
  const date = dateInMonth(dueDay <= closingDay ? addMonths(invoice, 1) : invoice, dueDay)
  return shiftDue ? nextWeekday(date) : date
}

/** Fatura em que a compra entra: a primeira que ainda não fechou na data dela. */
export function invoiceFor(bank: Bank, date: IsoDate): Month {
  const month = monthOf(date)
  for (const invoice of [addMonths(month, -1), month]) {
    const closing = closingDate(bank, invoice)
    if (closing === null) {
      if (invoice === month) return month
    } else if (date < closing) return invoice
  }
  return addMonths(month, 1)
}

/**
 * A fatura mais antiga cujo último vencimento, entre todos os bancos, ainda não passou.
 * Sem nenhum vencimento cadastrado, é o mês do calendário.
 */
export function currentInvoice(banks: Bank[], today: IsoDate): Month {
  const month = monthOf(today)
  for (let offset = -2; offset <= 1; offset++) {
    const invoice = addMonths(month, offset)
    if (banks.some((bank) => (dueDate(bank, invoice) ?? '') >= today)) return invoice
  }
  return month
}
