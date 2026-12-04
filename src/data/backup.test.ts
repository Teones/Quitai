import { describe, expect, it } from 'vitest'
import { markPaid, abate } from '../domain/payments.ts'
import { editPurchase, findOccurrence, removePurchase, type Purchase } from '../domain/purchase.ts'
import { initialData, type AppData } from './appData.ts'
import { backupText, readBackup, summary } from './backup.ts'
import { csvText } from './csv.ts'
import { exampleData } from './example.ts'

const today = '2026-11-25'

/** Dados de exemplo depois de pagar, abater, editar e excluir. */
function usedData(): AppData {
  const data = exampleData(today)
  let purchases = markPaid(data.purchases, [{ purchaseId: 'p2', key: '2026-11', personId: 'eu' }], today)
  purchases = abate(purchases, { purchaseId: 'p4', key: '1', personId: 'ana' }, 100, today)
  const fixed = purchases.find((p) => p.id === 'p2')!
  const next = findOccurrence(fixed, '2026-12')!
  const edited = editPurchase(fixed, '2026-12', { ...next, name: 'Academia nova', invoiceShift: 0 })
  if (!edited.ok) throw new Error(edited.error)
  const ended = removePurchase(edited.value, '2027-02', 'onward') as Purchase
  const skipped = removePurchase(ended, '2027-01', 'this') as Purchase
  return { ...data, purchases: purchases.map((p) => (p.id === 'p2' ? skipped : p)) }
}

/** O backup com uma alteração feita à mão. */
function tampered(change: (file: any) => void) {
  const file = JSON.parse(backupText(usedData(), today))
  change(file)
  return readBackup(JSON.stringify(file))
}

describe('backup', () => {
  it.each([initialData(), exampleData(today), usedData()])('volta igual ao que foi salvo', (data) => {
    expect(readBackup(backupText(data, today))).toEqual({ ok: true, value: { date: today, data } })
  })

  it.each(['', 'oi', '[]', 'null', '{"data":{}}'])('recusa o arquivo "%s"', (text) => {
    expect(readBackup(text)).toEqual({ ok: false, message: 'Este arquivo não é um backup do Quitaí.' })
  })

  it('recusa uma versão mais nova', () => {
    expect(tampered((f) => (f.data.version = 2))).toMatchObject({ message: expect.stringContaining('mais nova') })
  })

  it.each<[string, (file: any) => void]>([
    ['sem pessoas', (f) => (f.data.people = [])],
    ['sem a lista de compras', (f) => delete f.data.purchases],
    ['banco que não existe', (f) => (f.data.banks = [])],
    ['pessoa que não existe', (f) => f.data.people.pop()],
    ['valor negativo', (f) => (f.data.purchases[0].occurrences[0].shares[0].cents = -1)],
    ['valor em texto', (f) => (f.data.purchases[0].occurrences[0].shares[0].cents = '10')],
    ['pago a mais', (f) => (f.data.purchases[0].occurrences[0].shares[0].payments = [{ cents: 1e9, date: today, settled: false }])],
    ['data errada', (f) => (f.data.purchases[0].occurrences[0].date = '25/11/2026')],
    ['compra repetida', (f) => f.data.purchases.push(f.data.purchases[0])],
    ['tipo desconhecido', (f) => (f.data.purchases[0].kind = 'outro')],
    ['cor inválida', (f) => (f.data.people[0].color = 'red')],
  ])('recusa: %s', (_, change) => {
    expect(tampered(change)).toEqual({ ok: false, message: 'O backup está incompleto ou foi alterado.' })
  })

  it('resume o conteúdo', () => {
    expect(summary(initialData())).toBe('1 pessoa, 0 bancos e 0 compras')
  })
})

describe('CSV', () => {
  const lines = (data: AppData) => csvText(data, today).trimEnd().split('\r\n')

  it('tem uma linha por conta, com valores em reais', () => {
    const csv = lines(exampleData(today))
    expect(csv[0]).toBe('﻿Fatura;Data;Nome;Pessoa;Banco;Tipo;Valor;Abatido;Falta;Pago')
    expect(csv).toContain('Nov/2026;09/11/2026;"Passagem";"Ana";"Aurora";Único;127,35;60,00;67,35;não')
  })

  it('leva todas as parcelas e o fixo até a fatura atual', () => {
    const csv = lines(exampleData(today))
    expect(csv.filter((l) => l.includes('Tênis'))).toHaveLength(6)
    const fixed = csv.filter((l) => l.includes('Academia'))
    expect(fixed.at(-1)).toContain('Nov/2026')
  })

  it('protege aspas, ponto e vírgula e fórmulas', () => {
    const data = exampleData(today)
    data.people[0].name = '=1+1; "x"'
    expect(csvText(data, today)).toContain(`"'=1+1; ""x"""`)
  })
})
