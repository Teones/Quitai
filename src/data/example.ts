// Dados fictícios, só para ver as telas em desenvolvimento (endereço com ?exemplo).
import { currentInvoice, type Bank } from '../domain/cycle.ts'
import { addMonths, dateInMonth, type IsoDate } from '../domain/dates.ts'
import { abate, markPaid } from '../domain/payments.ts'
import { createPurchase, type NewPurchase } from '../domain/purchase.ts'
import type { ShareInput } from '../domain/split.ts'
import { initialData, type AppData } from './appData.ts'

export function exampleData(today: IsoDate): AppData {
  const banks: Bank[] = [
    {
      id: 'aurora',
      name: 'Aurora',
      color: '#B15CFF',
      cycle: { closingDay: 14, dueDay: 21, shiftClosing: false, shiftDue: true },
    },
    {
      id: 'boreal',
      name: 'Boreal',
      color: '#FF9F1C',
      cycle: { closingDay: 18, dueDay: 5, shiftClosing: true, shiftDue: true },
    },
  ]
  const now = currentInvoice(banks, today)
  const before = addMonths(now, -1)

  function buy(
    id: string,
    name: string,
    bankId: string,
    invoice: string,
    day: number,
    shares: ShareInput[],
    kind: NewPurchase['kind'] = 'single',
    count?: number,
  ) {
    return createPurchase({ id, name, bankId, invoice, date: dateInMonth(invoice, day), shares, kind, count })
  }

  const eu = (cents: number) => ({ personId: 'eu', cents })
  const ana = (cents: number) => ({ personId: 'ana', cents })
  const bruno = (cents: number) => ({ personId: 'bruno', cents })

  let purchases = [
    buy('p1', 'Livraria', 'aurora', before, 6, [ana(3270)]),
    buy('p2', 'Academia', 'aurora', before, 8, [eu(9900)], 'fixed'),
    buy('p3', 'Tênis', 'boreal', before, 10, [bruno(12490)], 'installment', 6),
    buy('p4', 'Pizza', 'aurora', now, 11, [eu(3600), ana(3600)]),
    buy('p5', 'Mercadinho', 'boreal', now, 12, [eu(1275)]),
    buy('p6', 'Passagem', 'aurora', now, 9, [ana(12735)]),
    buy('p7', 'Cinema', 'boreal', now, 3, [eu(4800)]),
  ]
  const toPay = [
    { purchaseId: 'p2', key: before, personId: 'eu' },
    { purchaseId: 'p7', key: '1', personId: 'eu' },
  ]
  purchases = markPaid(purchases, toPay, today)
  purchases = abate(purchases, { purchaseId: 'p6', key: '1', personId: 'ana' }, 6000, today)

  const start = initialData()
  return {
    ...start,
    people: [
      ...start.people,
      { id: 'ana', name: 'Ana', color: '#FF4D4D' },
      { id: 'bruno', name: 'Bruno', color: '#2ECC40' },
    ],
    banks,
    purchases,
  }
}
