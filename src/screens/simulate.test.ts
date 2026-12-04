import { describe, expect, it } from 'vitest'
import { exampleData } from '../data/example.ts'
import { chargeFor, whatsappLink } from './charge.ts'
import { optionInfo, simulateMessage, suggestFor } from './simulate.ts'

const data = exampleData('2026-11-25')

describe('quanto pagar', () => {
  it('só usa as contas em aberto da pessoa na fatura', () => {
    const [best] = suggestFor(data, '2026-11', 'ana', 11000)
    expect(best.sum).toBe(3600 + 6735)
    expect(best.items.map((e) => e.name).sort()).toEqual(['Passagem', 'Pizza'])
    expect(optionInfo(best, 11000)).toBe('2 compra(s) · sobra R$ 6,65')
  })
  it('usa a tolerância dos ajustes', () => {
    expect(suggestFor(data, '2026-11', 'eu', 900).map((o) => o.sum)).toEqual([1275])
    expect(suggestFor({ ...data, tolerance: 0 }, '2026-11', 'eu', 900)).toEqual([])
  })
  it('explica o resultado', () => {
    expect(simulateMessage('Ana', '', null)).toBe('Só entram as compras de Ana nesta fatura.')
    expect(simulateMessage('Ana', 'abc', null)).toBe('Valor inválido.')
    expect(simulateMessage('Ana', '1', [])).toContain('Nenhuma combinação')
  })
})

describe('cobrança', () => {
  it('lista o que a pessoa filtrada deve, por data', () => {
    expect(chargeFor(data, '2026-11', 'ana', '')).toEqual({
      personName: 'Ana',
      text: 'Oi, Ana! Segue os valores em aberto na fatura de Nov/2026:\n\n• 09/11 · Passagem: R$ 67,35\n• 11/11 · Pizza: R$ 36,00\n\nTotal que falta: R$ 103,35',
    })
  })
  it('usa o nome da pessoa e o mês da fatura', () => {
    const later = exampleData('2026-12-10')
    expect(chargeFor(later, '2026-12', 'eu', '')?.text).toMatch(/^Oi, Eu! Segue os valores em aberto na fatura de Dez\/2026:\n/)
  })
  it('só existe com pessoa filtrada e algo em aberto', () => {
    expect(chargeFor(data, '2026-11', '', '')).toBeNull()
    expect(chargeFor(data, '2026-11', 'ana', 'boreal')).toBeNull()
  })
  it('monta o link do WhatsApp', () => {
    expect(whatsappLink('Oi, Ana & cia')).toBe('https://wa.me/?text=Oi%2C%20Ana%20%26%20cia')
  })
})
