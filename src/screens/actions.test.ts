import { describe, expect, it } from 'vitest'
import { exampleData } from '../data/example.ts'
import { entriesIn } from '../domain/invoice.ts'
import { abatePreview, affectedNames, deletePurchase, paymentLine } from './actions.ts'

const data = exampleData('2026-11-25')
const purchase = (id: string) => data.purchases.find((p) => p.id === id)!

describe('abater parte', () => {
  it.each([
    ['', null, ''],
    ['-1', null, 'Valor inválido.'],
    ['0', null, 'Valor inválido.'],
    ['11', null, 'Passa do que falta (R$ 10,00).'],
    ['10', 1000, 'Vai quitar a compra.'],
    ['4', 400, 'Vai faltar R$ 6,00'],
  ])('"%s"', (text, cents, message) => expect(abatePreview(text, 1000)).toEqual({ cents, message }))

  it('mostra o histórico', () => {
    expect(paymentLine({ cents: 500, date: '2026-11-05', settled: false })).toBe('05/11 · R$ 5,00')
    expect(paymentLine({ cents: 500, date: '2026-11-05', settled: true })).toBe('05/11 · R$ 5,00 · quitou')
  })
})

describe('exclusão', () => {
  it('cita todas as pessoas da compra dividida', () => {
    expect(affectedNames(data, purchase('p4'), '1', 'this')).toBe('Eu e Ana')
  })
  it('exclui a compra inteira', () => {
    const rest = deletePurchase(data.purchases, 'p4', '1', 'this')
    expect(rest.map((p) => p.id)).not.toContain('p4')
    expect(rest).toHaveLength(data.purchases.length - 1)
  })
  it('em fixo, tira só a fatura escolhida', () => {
    const rest = deletePurchase(data.purchases, 'p2', '2026-11', 'this')
    expect(entriesIn(rest, '2026-11').some((e) => e.purchaseId === 'p2')).toBe(false)
    expect(entriesIn(rest, '2026-12').some((e) => e.purchaseId === 'p2')).toBe(true)
  })
})
