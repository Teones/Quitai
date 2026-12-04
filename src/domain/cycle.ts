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

/** A compra entra na primeira fatura que ainda não fechou na data dela. */
export function invoiceFor(bank: Bank, date: IsoDate): Month {
  const month = monthOf(date)

  // Um fechamento deslocado pode passar para o começo do mês seguinte.
  const previous = addMonths(month, -1)
  const previousClosing = closingDate(bank, previous)
  if (previousClosing !== null && date < previousClosing) return previous

  const closing = closingDate(bank, month)
  if (closing === null || date < closing) return month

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
    const stillOpen = banks.some((bank) => {
      const due = dueDate(bank, invoice)
      return due !== null && due >= today
    })
    if (stillOpen) return invoice
  }
  return month
}
