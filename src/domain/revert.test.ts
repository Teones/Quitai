import { describe, expect, it } from 'vitest'
import { createPurchase } from './purchase.ts'
import { revert } from './revert.ts'

const buy = (id: string, name = id) =>
  createPurchase({ id, kind: 'single', invoice: '2026-11', date: '2026-11-10', name, bankId: 'b', shares: [{ personId: 'eu', cents: 100 }] })

const a = buy('a')
const b = buy('b')
const c = buy('c')
const names = (list: ReturnType<typeof buy>[]) => list.map((p) => (p.kind === 'single' ? p.occurrences[0].name : p.id))

describe('desfazer', () => {
  it('tira a compra criada', () => expect(revert([a, b], [a], [a, b])).toEqual([a]))
  it('devolve a excluída no mesmo lugar', () => expect(revert([a, c], [a, b, c], [a, c])).toEqual([a, b, c]))
  it('volta a versão anterior da alterada', () => {
    const edited = buy('b', 'novo')
    expect(names(revert([a, edited], [a, b], [a, edited]))).toEqual(['a', 'b'])
  })
  it('não apaga o que chegou de outro aparelho', () => {
    expect(revert([a, b, c], [a], [a, b])).toEqual([a, c])
  })
  it('mantém a alteração de outro aparelho numa compra em que não mexi', () => {
    const remote = buy('a', 'de outro')
    expect(names(revert([remote], [a, b], [a]))).toEqual(['de outro', 'b'])
  })
  it('não traz de volta o que outro aparelho excluiu', () => {
    expect(revert([b], [a], [a, b])).toEqual([])
  })
})
