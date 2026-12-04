import { describe, expect, it } from 'vitest'
import { chargeText, entriesIn, entriesTotal, filterEntries } from './invoice.ts'
import { abate, markPaid, removePayment, reopen } from './payments.ts'
import {
  affectedPeople,
  createPurchase,
  editPurchase,
  findOccurrence,
  isPaid,
  isRecurring,
  occurrencesIn,
  remaining,
  removePurchase,
  type Edit,
  type NewPurchase,
  type Purchase,
} from './purchase.ts'

const base = {
  id: 'p1',
  invoice: '2026-11',
  date: '2026-11-10',
  name: 'Mercado',
  bankId: 'b1',
  shares: [
    { personId: 'ana', cents: 1000 },
    { personId: 'bia', cents: 500 },
  ],
}
const single = () => createPurchase({ ...base, kind: 'single' })
const installment = () => createPurchase({ ...base, kind: 'installment', count: 4 })
const fixed = (extra: Partial<NewPurchase> = {}) => createPurchase({ ...base, ...extra, kind: 'fixed' })

const ref = (key: string, personId = 'ana') => ({ purchaseId: 'p1', key, personId })
const share = (p: Purchase, key: string, personId = 'ana') =>
  findOccurrence(p, key)!.shares.find((s) => s.personId === personId)!
const pay = (p: Purchase, key: string, personId = 'ana') => markPaid([p], [ref(key, personId)], '2026-11-15')[0]
const edit = (p: Purchase, key: string, change: Partial<Edit>) => {
  const o = findOccurrence(p, key)!
  return editPurchase(p, key, {
    date: o.date,
    name: o.name,
    bankId: o.bankId,
    shares: o.shares.map(({ personId, cents }) => ({ personId, cents })),
    invoiceShift: 0,
    ...change,
  })
}
const edited = (p: Purchase, key: string, change: Partial<Edit>) => {
  const r = edit(p, key, change)
  if (!r.ok) throw new Error(r.error)
  return r.value
}
const names = (p: Purchase | null, months: string[]) => months.map((m) => (p && occurrencesIn(p, m)[0]?.name) || '-')
const MONTHS = ['2026-11', '2026-12', '2027-01', '2027-02']

describe('criação', () => {
  it('parcelada repete o valor da parcela e mantém a data', () => {
    const p = installment()
    const last = occurrencesIn(p, '2027-02')[0]
    expect(last).toMatchObject({ key: '4', date: '2026-11-10' })
    expect(entriesTotal(entriesIn([p], '2027-02'))).toBe(1500)
    expect(entriesIn([p], '2027-02')[0].tag).toBe('4/4')
    expect(entriesIn([p], '2027-03')).toEqual([])
  })
  it('recusa parcelas fora de 2 a 48 e nome vazio', () => {
    for (const count of [1, 49, 2.5]) {
      expect(() => createPurchase({ ...base, kind: 'installment', count })).toThrow()
    }
    expect(() => createPurchase({ ...base, kind: 'single', name: '  ' })).toThrow()
  })
  it('fixo não tem fim e a data avança mês a mês', () => {
    const p = fixed({ date: '2026-12-31', invoice: '2026-12' })
    expect(occurrencesIn(p, '2027-02')[0].date).toBe('2027-02-28')
    expect(occurrencesIn(p, '2027-03')[0].date).toBe('2027-03-31')
    expect(occurrencesIn(p, '2040-01')).toHaveLength(1)
    expect(occurrencesIn(p, '2026-11')).toEqual([])
  })
})

describe('pagamentos', () => {
  it('cada pessoa é uma conta separada', () => {
    const p = pay(single(), '1')
    expect(isPaid(share(p, '1'))).toBe(true)
    expect(isPaid(share(p, '1', 'bia'))).toBe(false)
    expect(share(p, '1').payments).toEqual([{ cents: 1000, date: '2026-11-15', settled: true }])
  })
  it('reabrir tira só a quitação', () => {
    let list = abate([single()], ref('1'), 300, '2026-11-11')
    list = markPaid(list, [ref('1')], '2026-11-12')
    list = reopen(list, [ref('1')])
    expect(share(list[0], '1').payments).toEqual([{ cents: 300, date: '2026-11-11', settled: false }])
  })
  it('abatimento do restante quita; acima do que falta é ignorado', () => {
    let list = abate([single()], ref('1'), 1001, '2026-11-11')
    expect(share(list[0], '1').payments).toEqual([])
    list = abate(list, ref('1'), 1000, '2026-11-11')
    expect(share(list[0], '1').payments[0].settled).toBe(true)
  })
  it('remover um abatimento reabre', () => {
    let list = abate([single()], ref('1'), 300, '2026-11-11')
    list = markPaid(list, [ref('1')], '2026-11-12')
    list = removePayment(list, ref('1'), 0)
    expect(remaining(share(list[0], '1'))).toBe(300)
    expect(share(list[0], '1').payments[0].settled).toBe(false)
  })
  it('em fixo, grava só a fatura mexida', () => {
    const p = pay(fixed(), '2026-12')
    expect(p.kind === 'fixed' && Object.keys(p.saved)).toEqual(['2026-12'])
    expect(isPaid(share(p, '2027-01'))).toBe(false)
  })
})

describe('edição', () => {
  it('bloqueia quando alguém desta fatura já pagou', () => {
    expect(edit(pay(single(), '1'), '1', { name: 'Feira' })).toEqual({ ok: false, error: 'someone-paid' })
  })
  it.each([
    ['parcelada', installment, ['1', '2', '3', '4']],
    ['fixo', fixed, MONTHS],
  ])('%s: vale desta em diante sem mexer em pagas', (_, make, keys) => {
    const p = edited(pay(make(), keys[2]), keys[1], { name: 'Feira' })
    expect(names(p, MONTHS)).toEqual(['Mercado', 'Feira', 'Mercado', 'Feira'])
  })
  it.each([
    ['parcelada', installment, ['2', '3']],
    ['fixo', fixed, ['2026-12', '2027-01']],
  ])('%s: com parcela futura paga, bloqueia mudar data ou fatura', (_, make, [key, later]) => {
    const p = pay(make(), later)
    expect(edit(p, key, { date: '2026-11-12' })).toEqual({ ok: false, error: 'later-paid' })
    expect(edit(p, key, { invoiceShift: 1 })).toEqual({ ok: false, error: 'later-paid' })
    expect(edit(p, key, { name: 'Feira' }).ok).toBe(true)
  })
  it('mantém abatimentos e recusa valor que não os comporte', () => {
    const p = abate([installment()], ref('3'), 600, '2026-11-11')[0]
    const shares = (cents: number) => [{ personId: 'ana', cents }, base.shares[1]]
    expect(remaining(share(edited(p, '1', { shares: shares(700) }), '3'))).toBe(100)
    expect(edit(p, '1', { shares: shares(600) })).toEqual({ ok: false, error: 'payments-conflict' })
    expect(edit(p, '1', { shares: [base.shares[1]] })).toEqual({ ok: false, error: 'payments-conflict' })
  })
  it('fixo: adiar a fatura deixa o mês pulado sem cobrança', () => {
    const p = edited(fixed(), '2026-12', { invoiceShift: 1 })
    expect(names(p, MONTHS)).toEqual(['Mercado', '-', 'Mercado', 'Mercado'])
  })
  it('fixo: não recua sobre a fatura anterior, mas desfaz um adiamento', () => {
    expect(edit(fixed(), '2026-12', { invoiceShift: -1 })).toEqual({ ok: false, error: 'overlaps-earlier' })
    const adiado = edited(fixed(), '2026-12', { invoiceShift: 1 })
    expect(names(edited(adiado, '2027-01', { invoiceShift: -1 }), MONTHS)).toEqual(Array(4).fill('Mercado'))
  })
  it('fixo: editar sem mudar a data preserva o dia 31', () => {
    const p = fixed({ date: '2026-12-31', invoice: '2026-12' })
    const next = edited(p, '2027-02', { name: 'Feira' })
    expect(occurrencesIn(next, '2027-03')[0].date).toBe('2027-03-31')
  })
})

describe('exclusão', () => {
  it('exclui a compra inteira e cita as pessoas', () => {
    expect(affectedPeople(single(), '1', 'this')).toEqual(['ana', 'bia'])
    expect(removePurchase(single(), '1', 'this')).toBeNull()
  })
  it.each([
    ['parcelada', installment, ['1', '2', '3', '4']],
    ['fixo', fixed, MONTHS],
  ])('%s: só esta', (_, make, keys) => {
    expect(names(removePurchase(make(), keys[1], 'this'), MONTHS)).toEqual(['Mercado', '-', 'Mercado', 'Mercado'])
  })
  it.each([
    ['parcelada', installment, ['1', '2', '3', '4']],
    ['fixo', fixed, MONTHS],
  ])('%s: desta em diante preserva o que foi pago', (_, make, keys) => {
    const p = removePurchase(pay(make(), keys[2]), keys[1], 'onward')!
    expect(names(p, MONTHS)).toEqual(['Mercado', '-', 'Mercado', '-'])
    expect(occurrencesIn(p, '2027-01')[0].shares.map((s) => s.personId)).toEqual(['ana'])
  })
  it('encerrar um fixo desde o começo apaga a compra', () => {
    expect(removePurchase(fixed(), '2026-11', 'onward')).toBeNull()
  })
  it('fixo encerrado deixa de ser recorrente na última fatura', () => {
    const p = removePurchase(fixed(), '2027-01', 'onward')!
    expect(isRecurring(p, '2026-11')).toBe(true)
    expect(isRecurring(p, '2026-12')).toBe(false)
  })
})

describe('fatura', () => {
  it('filtra sem considerar acentos', () => {
    const entries = entriesIn([createPurchase({ ...base, kind: 'single', name: 'Violão' })], '2026-11')
    expect(filterEntries(entries, { paid: false, query: 'violao', personId: 'bia' })).toHaveLength(1)
    expect(filterEntries(entries, { paid: true })).toEqual([])
  })
  it('monta a cobrança com o que falta', () => {
    const list = abate([installment()], ref('1'), 400, '2026-11-11')
    const entries = filterEntries(entriesIn(list, '2026-11'), { paid: false, personId: 'ana' })
    expect(chargeText('Ana', '2026-11', entries, 'Boreal')).toBe(
      'Oi, Ana! Segue os valores em aberto na fatura de Nov/2026 (Boreal):\n\n• 10/11 · Mercado (1/4): R$ 6,00\n\nTotal que falta: R$ 6,00',
    )
  })
})
