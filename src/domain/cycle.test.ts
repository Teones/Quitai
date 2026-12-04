import { describe, expect, it } from 'vitest'
import { closingDate, currentInvoice, dueDate, invoiceFor, type Bank } from './cycle.ts'
import { addMonths, dateInMonth, nextWeekday, shiftDate } from './dates.ts'
import { aurora, boreal, semCiclo } from './testBanks.ts'

const banks = [aurora, boreal, semCiclo]

describe('datas', () => {
  it('usa o último dia quando o dia não existe', () => {
    expect(dateInMonth('2027-02', 31)).toBe('2027-02-28')
    expect(dateInMonth('2028-02', 30)).toBe('2028-02-29')
    expect(shiftDate('2026-12-31', 2)).toBe('2027-02-28')
  })
  it('vira o ano', () => {
    expect(addMonths('2026-12', 1)).toBe('2027-01')
    expect(addMonths('2027-01', -1)).toBe('2026-12')
  })
  it('leva o fim de semana para segunda', () => {
    expect(nextWeekday('2026-11-28')).toBe('2026-11-30')
    expect(nextWeekday('2026-11-29')).toBe('2026-11-30')
    expect(nextWeekday('2026-11-27')).toBe('2026-11-27')
  })
})

describe('fechamento e vencimento', () => {
  it('só desloca o fechamento nos bancos configurados', () => {
    expect(closingDate(aurora, '2026-11')).toBe('2026-11-14')
    expect(closingDate(boreal, '2026-10')).toBe('2026-10-19')
  })
  it('desloca o vencimento e joga para o mês seguinte quando preciso', () => {
    expect(dueDate(aurora, '2026-11')).toBe('2026-11-23')
    expect(dueDate(boreal, '2026-11')).toBe('2026-12-07')
    expect(dueDate(boreal, '2026-12')).toBe('2027-01-05')
  })
  it('respeita a correção de um mês específico', () => {
    const corrigido = { ...aurora, overrides: { '2026-11': { closing: '2026-11-16', due: '2026-11-24' } } }
    expect(closingDate(corrigido, '2026-11')).toBe('2026-11-16')
    expect(dueDate(corrigido, '2026-11')).toBe('2026-11-24')
    expect(closingDate(corrigido, '2026-12')).toBe('2026-12-14')
    expect(invoiceFor(corrigido, '2026-11-15')).toBe('2026-11')
  })
})

describe('fatura da compra', () => {
  it('no dia do fechamento ou depois vai para a seguinte', () => {
    expect(invoiceFor(aurora, '2026-11-13')).toBe('2026-11')
    expect(invoiceFor(aurora, '2026-11-14')).toBe('2026-12')
  })
  it('considera o fechamento deslocado', () => {
    expect(invoiceFor(boreal, '2026-10-18')).toBe('2026-10')
    expect(invoiceFor(boreal, '2026-10-19')).toBe('2026-11')
  })
  it('acompanha um fechamento que passou para o mês seguinte', () => {
    const fimDoMes: Bank = { ...boreal, cycle: { ...boreal.cycle!, closingDay: 31 } }
    // 31/10/2026 é sábado: fecha em 02/11.
    expect(invoiceFor(fimDoMes, '2026-11-01')).toBe('2026-10')
    expect(invoiceFor(fimDoMes, '2026-11-02')).toBe('2026-11')
  })
  it('sem ciclo, fica no mês da data', () => expect(invoiceFor(semCiclo, '2026-11-30')).toBe('2026-11'))
})

describe('fatura atual', () => {
  it('só avança depois do último vencimento entre os bancos', () => {
    expect(currentInvoice(banks, '2026-11-24')).toBe('2026-11')
    expect(currentInvoice(banks, '2026-12-07')).toBe('2026-11')
    expect(currentInvoice(banks, '2026-12-08')).toBe('2026-12')
  })
  it('atravessa o ano', () => {
    expect(currentInvoice(banks, '2027-01-05')).toBe('2026-12')
    expect(currentInvoice(banks, '2027-01-06')).toBe('2027-01')
  })
  it('sem vencimentos, é o mês do calendário', () => {
    expect(currentInvoice([semCiclo], '2026-12-04')).toBe('2026-12')
    expect(currentInvoice([], '2026-12-04')).toBe('2026-12')
  })
})
