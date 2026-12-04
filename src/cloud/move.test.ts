import { describe, expect, it } from 'vitest'
import { initialData } from '../data/appData.ts'
import { exampleData } from '../data/example.ts'
import { hasContent, moveCase, sameData } from './move.ts'

const device = exampleData('2026-11-25')
const other = { ...device, tolerance: 0 }

describe('dados do aparelho ao entrar na conta', () => {
  it('aparelho vazio: nada a fazer', () => expect(moveCase(initialData(), device)).toBe('nothing'))
  it('conta vazia: oferece o envio', () => expect(moveCase(device, initialData())).toBe('send'))
  it('os dois com dados: pergunta', () => expect(moveCase(device, other)).toBe('choose'))
  it('já iguais: o envio chegou', () => expect(moveCase(device, { ...device })).toBe('sent'))
})

describe('tem conteúdo', () => {
  it('não, no app novo', () => expect(hasContent(initialData())).toBe(false))
  it('sim, se renomeou a pessoa ou mudou a tolerância', () => {
    const fresh = initialData()
    expect(hasContent({ ...fresh, people: [{ ...fresh.people[0], name: 'Ana' }] })).toBe(true)
    expect(hasContent({ ...fresh, tolerance: 0 })).toBe(true)
  })
})

describe('mesmos dados', () => {
  it('ignora a ordem dos campos e das compras, como volta da nuvem', () => {
    const shuffled = {
      purchases: [...device.purchases].reverse(),
      tolerance: device.tolerance,
      banks: device.banks.map(({ id, ...rest }) => ({ ...rest, id })),
      people: device.people,
      version: device.version,
    }
    expect(sameData(device, shuffled)).toBe(true)
  })
  it('percebe uma compra a menos', () => {
    expect(sameData(device, { ...device, purchases: device.purchases.slice(1) })).toBe(false)
  })
})
