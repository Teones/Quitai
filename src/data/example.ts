// Dados fictícios, só para ver as telas em desenvolvimento (endereço com ?exemplo).
import { currentInvoice, type Bank } from '../domain/cycle.ts'
import { addMonths, dateInMonth, type IsoDate } from '../domain/dates.ts'
import { abate, markPaid } from '../domain/payments.ts'
import { createPurchase, type NewPurchase } from '../domain/purchase.ts'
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

  const buy = (
    id: string,
    name: string,
    bankId: string,
    invoice: string,
    day: number,
    shares: [string, number][],
    kind: 'single' | 'fixed' | number = 'single',
  ) => {
    const base = {
      id,
      name,
      bankId,
      invoice,
      date: dateInMonth(invoice, day),
      shares: shares.map(([personId, cents]) => ({ personId, cents })),
    }
    const input: NewPurchase =
      typeof kind === 'number' ? { ...base, kind: 'installment', count: kind } : { ...base, kind }
    return createPurchase(input)
  }

  let purchases = [
    buy('p1', 'Livraria', 'aurora', before, 6, [['ana', 3270]]),
    buy('p2', 'Academia', 'aurora', before, 8, [['eu', 9900]], 'fixed'),
    buy('p3', 'Tênis', 'boreal', before, 10, [['bruno', 12490]], 6),
    buy('p4', 'Pizza', 'aurora', now, 11, [['eu', 3600], ['ana', 3600]]),
    buy('p5', 'Mercadinho', 'boreal', now, 12, [['eu', 1275]]),
    buy('p6', 'Passagem', 'aurora', now, 9, [['ana', 12735]]),
    buy('p7', 'Cinema', 'boreal', now, 3, [['eu', 4800]]),
  ]
  purchases = markPaid(
    purchases,
    [
      { purchaseId: 'p2', key: before, personId: 'eu' },
      { purchaseId: 'p7', key: '1', personId: 'eu' },
    ],
    today,
  )
  purchases = abate(purchases, { purchaseId: 'p6', key: '1', personId: 'ana' }, 6000, today)

  return {
    ...initialData(),
    people: [
      ...initialData().people,
      { id: 'ana', name: 'Ana', color: '#FF4D4D' },
      { id: 'bruno', name: 'Bruno', color: '#2ECC40' },
    ],
    banks,
    purchases,
  }
}
