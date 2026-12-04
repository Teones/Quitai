import { describe, expect, it } from 'vitest'
import { currentInvoice, type Bank } from './cycle.ts'
import { overdueEntries } from './invoice.ts'
import { markPaid } from './payments.ts'
import { createPurchase, type Purchase } from './purchase.ts'
import { aurora, boreal, semCiclo } from './testBanks.ts'

const banks = [aurora, boreal, semCiclo]

const buy = (bank: Bank, kind: 'single' | 'fixed' = 'single'): Purchase =>
  createPurchase({
    id: bank.id,
    kind,
    invoice: '2026-11',
    date: '2026-11-10',
    name: 'Compra',
    bankId: bank.id,
    shares: [{ personId: 'ana', cents: 1000 }],
  })

const late = (list: Purchase[], today: string, all = banks) =>
  overdueEntries(list, all, today).map((e) => `${e.invoice} ${e.bankId}`)

describe('atraso', () => {
  const list = [buy(aurora), buy(boreal)]

  it('no dia do vencimento ainda não está atrasada', () => expect(late(list, '2026-11-23')).toEqual([]))

  it('banco já vencido atrasa mesmo com a fatura ainda atual por causa de outro', () => {
    expect(currentInvoice(banks, '2026-11-24')).toBe('2026-11')
    expect(late(list, '2026-11-24')).toEqual(['2026-11 aurora'])
  })

  it('o outro banco atrasa depois do vencimento dele', () => {
    expect(late(list, '2026-12-07')).toEqual(['2026-11 aurora'])
    expect(late(list, '2026-12-08')).toEqual(['2026-11 aurora', '2026-11 boreal'])
  })

  it('conta paga não atrasa', () => {
    const paid = markPaid(list, [{ purchaseId: 'aurora', key: '1', personId: 'ana' }], '2026-11-20')
    expect(late(paid, '2026-11-24')).toEqual([])
  })

  it('em fixo, junta todas as faturas vencidas', () => {
    expect(late([buy(aurora, 'fixed')], '2027-01-10')).toEqual(['2026-11 aurora', '2026-12 aurora'])
  })

  it('pega uma fatura à frente da atual que já venceu', () => {
    const curto: Bank = { ...aurora, id: 'curto', cycle: { ...aurora.cycle!, closingDay: 1, dueDay: 3 } }
    const longo: Bank = { ...boreal, id: 'longo', cycle: { ...boreal.cycle!, closingDay: 28, dueDay: 27 } }
    const december = createPurchase({
      id: 'p',
      kind: 'single',
      invoice: '2026-12',
      date: '2026-11-05',
      name: 'Compra',
      bankId: 'curto',
      shares: [{ personId: 'ana', cents: 1000 }],
    })
    expect(currentInvoice([curto, longo], '2026-12-10')).toBe('2026-11')
    expect(late([december], '2026-12-10', [curto, longo])).toEqual(['2026-12 curto'])
  })

  it('banco sem vencimento só atrasa em fatura anterior à atual', () => {
    expect(late([buy(semCiclo)], '2026-12-07')).toEqual([])
    expect(late([buy(semCiclo)], '2026-12-08')).toEqual(['2026-11 sem-ciclo'])
  })
})
