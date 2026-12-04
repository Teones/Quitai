import { describe, expect, it } from 'vitest'
import { freeColor, isSimilar, isTooDark, PALETTE } from './colors.ts'
import { createPurchase } from './purchase.ts'
import { removalError, validateItem, type Person } from './settings.ts'
import { splitDifference, splitEqually, splitIsValid } from './split.ts'
import { suggestPayments } from './suggest.ts'

describe('divisão', () => {
  it('centavos que sobram vão para quem foi selecionado primeiro', () => {
    expect(splitEqually(1000, ['c', 'a', 'b']).map((s) => s.cents)).toEqual([334, 333, 333])
  })
  it('por valor, a soma tem que bater e ninguém fica com zero', () => {
    const shares = [{ personId: 'a', cents: 600 }, { personId: 'b', cents: 300 }]
    expect(splitDifference(1000, shares)).toBe(100)
    expect(splitIsValid(900, shares)).toBe(true)
    expect(splitIsValid(600, [shares[0], { personId: 'b', cents: 0 }])).toBe(false)
  })
})

describe('quanto pagar', () => {
  const suggest = (values: number[], have: number, tol?: number) => suggestPayments(values, (v) => v, have, tol)

  it('prefere ficar abaixo do valor', () => {
    // sobrar 200 (pontos 200) ganha de passar 100 (pontos 300)
    expect(suggest([800, 1100], 1000).map((o) => o.sum)).toEqual([800, 1100])
  })
  it('não passa da tolerância', () => {
    expect(suggest([1600], 1000)).toEqual([])
    expect(suggest([1100], 1000, 0)).toEqual([])
  })
  it('dá no máximo 3 opções, com as contas de cada uma', () => {
    const options = suggest([100, 200, 300, 400], 500)
    expect(options).toHaveLength(3)
    for (const o of options) expect(o.items.reduce((a, b) => a + b, 0)).toBe(o.sum)
    expect(options[0].sum).toBe(500)
  })
})

describe('ajustes', () => {
  const ana: Person = { id: 'a', name: 'Ana', color: '#FF4D4D' }
  const novo = (over: Partial<Person>): Person => ({ id: 'n', name: 'Bia', color: '#00E5FF', ...over })
  const check = (item: Person) => validateItem(item, [ana], [ana])

  it('valida nome e cor', () => {
    expect(check(novo({}))).toBeNull()
    expect(check(novo({ name: ' ' }))).toBe('no-name')
    expect(check(novo({ name: 'ana' }))).toBe('duplicate-name')
    expect(check(novo({ color: '#101010' }))).toBe('dark-color')
    expect(check(novo({ color: '#ff4d4d' }))).toBe('duplicate-color')
  })
  it('aceita cor repetida quando as sugeridas acabam', () => {
    const all = PALETTE.map((p, i) => ({ id: String(i), name: p.name, color: p.color }))
    expect(validateItem(novo({ color: ana.color }), all, all)).toBeNull()
  })
  it('cores: escura, parecida e livre', () => {
    expect(isTooDark('#000080')).toBe(true)
    expect(isSimilar('#FF4D4D', '#FF5555')).toBe(true)
    expect(freeColor(['#ff4d4d'])).toBe('#FF9F1C')
  })
  it('não remove item em uso nem a última pessoa', () => {
    const p = createPurchase({
      id: 'p', kind: 'fixed', invoice: '2026-11', date: '2026-11-01', name: 'x', bankId: 'b',
      shares: [{ personId: 'a', cents: 1 }],
    })
    expect(removalError('person', 'a', 3, [p])).toBe('in-use')
    expect(removalError('bank', 'b', 3, [p])).toBe('in-use')
    expect(removalError('person', 'z', 1, [p])).toBe('last-one')
    expect(removalError('bank', 'z', 1, [p])).toBeNull()
    expect(removalError('bank', 'z', 2, [p])).toBeNull()
  })
})
