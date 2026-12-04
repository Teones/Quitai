import { describe, expect, it } from 'vitest'
import { initialData, type AppData } from '../data/appData.ts'
import { entriesIn } from '../domain/invoice.ts'
import { markPaid } from '../domain/payments.ts'
import { aurora, boreal } from '../domain/testBanks.ts'
import {
  changeDateOrBank,
  editForm,
  missingFields,
  newForm,
  saveEditedPurchase,
  saveNewPurchase,
  splitMessage,
  targetInvoice,
  toggleNextInvoice,
  togglePerson,
  type PurchaseForm,
  type SaveResult,
} from './purchaseForm.ts'

const data: AppData = {
  ...initialData(),
  people: [...initialData().people, { id: 'ana', name: 'Ana', color: '#FF4D4D' }],
  banks: [aurora, boreal],
}

const filled = (over: Partial<PurchaseForm> = {}): PurchaseForm => ({
  ...newForm('2026-11-10'),
  value: '100,00',
  name: 'Mercado',
  people: ['eu'],
  bankId: 'aurora',
  ...over,
})

const saved = (result: SaveResult) => {
  if (!result.ok) throw new Error(result.message)
  return result
}
const rows = (d: AppData, invoice: string) =>
  entriesIn(d.purchases, invoice).map((e) => `${e.name} ${e.personId} ${e.share.cents} ${e.tag}`.trim())

describe('novo gasto', () => {
  it('diz o que falta', () => {
    expect(missingFields(newForm('2026-11-10'), false)).toEqual(['valor válido', 'nome', 'pessoa', 'banco'])
    expect(missingFields(filled({ date: '' }), false)).toEqual(['data'])
    expect(missingFields(filled({ value: '-5' }), false)).toEqual(['valor válido'])
    expect(missingFields(filled({ kind: 'installment', count: '49' }), false)).toEqual(['parcelas (2 a 48)'])
    expect(missingFields(filled({ value: '0,01', people: ['eu', 'ana'] }), false)).toEqual(['divisão que feche'])
  })

  it('marca "Próxima fatura" pelo fechamento do banco', () => {
    const before = changeDateOrBank(data.banks, filled({ bankId: '' }), { bankId: 'aurora' })
    expect(targetInvoice(before)).toBe('2026-11')
    const after = changeDateOrBank(data.banks, before, { date: '2026-11-14' })
    expect(targetInvoice(after)).toBe('2026-12')
  })

  it('depois de marcada à mão, não muda sozinha', () => {
    const manual = toggleNextInvoice(filled())
    expect(targetInvoice(changeDateOrBank(data.banks, manual, { date: '2026-11-02' }))).toBe('2026-12')
  })

  it('confere a divisão por valor', () => {
    const form = filled({ people: ['eu', 'ana'], mode: 'custom', values: { eu: '60', ana: '30' } })
    expect(splitMessage(form)).toEqual({ ok: false, text: 'Faltam R$ 10,00' })
    expect(missingFields(form, false)).toEqual(['divisão que feche'])
    expect(splitMessage({ ...form, values: { eu: '60', ana: '40' } }).ok).toBe(true)
  })

  it('divide igual na ordem da seleção', () => {
    const form = togglePerson(togglePerson(filled({ value: '0,03', people: [] }), 'ana'), 'eu')
    expect(rows(saved(saveNewPurchase(data, form)).data, '2026-11')).toEqual(['Mercado ana 2', 'Mercado eu 1'])
  })

  it('grava parcelado', () => {
    const result = saved(saveNewPurchase(data, filled({ kind: 'installment', count: '3' })))
    expect(result.invoice).toBe('2026-11')
    expect(rows(result.data, '2027-01')).toEqual(['Mercado eu 10000 3/3'])
  })
})

describe('edição', () => {
  const parceled = saved(saveNewPurchase(data, filled({ kind: 'installment', count: '3' }))).data
  const id = parceled.purchases[0].id
  const open = (key: string) => editForm(parceled.purchases[0], key)!

  it('abre a parcela com a data da compra e a fatura dela', () => {
    expect(open('3')).toMatchObject({ value: '100,00', date: '2026-11-10', offset: 0, installmentIndex: 2 })
    expect(targetInvoice(open('3'))).toBe('2027-01')
  })

  it('vale desta fatura em diante', () => {
    const result = saved(saveEditedPurchase(parceled, id, '2', { ...open('2'), name: 'Feira' }))
    expect(result.invoice).toBe('2026-12')
    expect(rows(result.data, '2026-11')).toEqual(['Mercado eu 10000 1/3'])
    expect(rows(result.data, '2027-01')).toEqual(['Feira eu 10000 3/3'])
  })

  it('"Próxima fatura" empurra esta e as seguintes', () => {
    const result = saved(saveEditedPurchase(parceled, id, '2', toggleNextInvoice(open('2'))))
    expect(result.invoice).toBe('2027-01')
    expect(rows(result.data, '2026-12')).toEqual([])
    expect(rows(result.data, '2027-02')).toEqual(['Mercado eu 10000 3/3'])
  })

  it('explica por que não deixa editar', () => {
    const paid = { ...parceled, purchases: markPaid(parceled.purchases, [{ purchaseId: id, key: '1', personId: 'eu' }], '2026-11-12') }
    expect(saveEditedPurchase(paid, id, '1', open('1'))).toMatchObject({ ok: false, message: expect.stringContaining('já pagou') })
  })

  it('reconhece a divisão por valor', () => {
    const form = filled({ people: ['eu', 'ana'], mode: 'custom', values: { eu: '70', ana: '30' } })
    const result = saved(saveNewPurchase(data, form))
    expect(editForm(result.data.purchases[0], '1')).toMatchObject({ mode: 'custom', values: { eu: '70,00', ana: '30,00' } })
  })
})
