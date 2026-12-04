import { describe, expect, it } from 'vitest'
import { initialData } from '../data/appData.ts'
import { exampleData } from '../data/example.ts'
import { diffData, hasChanges, readData } from './cloudData.ts'
import { cloudStatus } from './cloudStatus.ts'

const data = exampleData('2026-11-25')
const { purchases, ...settings } = data

describe('o que gravar', () => {
  it('nada, se nada mudou', () => expect(hasChanges(diffData(data, { ...data }))).toBe(false))

  it('só a compra alterada', () => {
    const changed = { ...purchases[1] }
    const next = { ...data, purchases: purchases.map((p, i) => (i === 1 ? changed : p)) }
    expect(diffData(data, next)).toEqual({ settings: null, put: [changed], remove: [] })
  })

  it('a excluída sai', () => {
    const next = { ...data, purchases: purchases.slice(1) }
    expect(diffData(data, next)).toEqual({ settings: null, put: [], remove: [purchases[0].id] })
  })

  it('ajustes vão para o documento do usuário, sem as compras', () => {
    const changes = diffData(data, { ...data, tolerance: 0 })
    expect(changes.settings).toEqual({ ...settings, tolerance: 0 })
    expect(changes.put).toEqual([])
  })
})

describe('o que ler', () => {
  it('monta os dados', () => expect(readData({ settings, purchases, fromCache: true })).toEqual(data))

  it('cópia vazia sem o servidor não é conta vazia', () => {
    expect(readData({ settings: null, purchases: [], fromCache: true })).toBeNull()
  })

  it('conta nova, confirmada pelo servidor, começa vazia', () => {
    expect(readData({ settings: null, purchases: [], fromCache: false })).toEqual(initialData())
  })

  it('não abre uma versão desconhecida', () => {
    const newer = { ...settings, version: 2 as 1 }
    expect(() => readData({ settings: newer, purchases, fromCache: false })).toThrow()
  })
})

describe('status', () => {
  const ok = { failed: false, online: true, pending: false }
  it.each([
    [ok, 'saved'],
    [{ ...ok, pending: true }, 'saving'],
    [{ ...ok, online: false, pending: true }, 'offline'],
    [{ ...ok, failed: true, online: false }, 'error'],
  ] as const)('%o', (situation, expected) => expect(cloudStatus(situation)).toBe(expected))
})
