import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { initialData, type AppData } from './appData.ts'
import { localRepository } from './repository.ts'

describe('armazenamento no aparelho', () => {
  it('começa vazio, só com a pessoa "Eu"', () => {
    expect(initialData()).toMatchObject({ people: [{ name: 'Eu' }], banks: [], purchases: [], tolerance: 500 })
  })
  it('grava e lê de volta', async () => {
    const repo = localRepository('teste-ida-e-volta')
    expect(await repo.load()).toBeNull()
    const data = { ...initialData(), tolerance: 700 }
    await repo.save(data)
    expect(await localRepository('teste-ida-e-volta').load()).toEqual(data)
  })
  it('recusa dados de versão desconhecida', async () => {
    const repo = localRepository('teste-versao')
    await repo.save({ ...initialData(), version: 99 } as unknown as AppData)
    await expect(repo.load()).rejects.toThrow('99')
  })
})
