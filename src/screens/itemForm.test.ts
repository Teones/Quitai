import { describe, expect, it } from 'vitest'
import { initialData, type AppData } from '../data/appData.ts'
import { exampleData } from '../data/example.ts'
import { clearCorrection, correct, monthDates, openForm, removeItem, saveForm, type ItemForm } from './itemForm.ts'

const empty = initialData()
const bank = (over: Partial<ItemForm> = {}): ItemForm => ({
  ...openForm(empty, 'bank'),
  name: 'Cometa',
  closingDay: '14',
  dueDay: '21',
  ...over,
})
const saved = (data: AppData, form: ItemForm) => {
  const result = saveForm(data, form)
  if (!result.ok) throw new Error(result.message)
  return result.data
}
const message = (form: ItemForm) => {
  const result = saveForm(empty, form)
  return result.ok ? '' : result.message
}

describe('cadastro de banco', () => {
  it('grava o ciclo, com o vencimento sempre saindo do fim de semana', () => {
    expect(saved(empty, bank({ shiftClosing: true })).banks[0]).toMatchObject({
      name: 'Cometa',
      cycle: { closingDay: 14, dueDay: 21, shiftClosing: true, shiftDue: true },
    })
  })
  it('aceita os dois dias vazios, mas não só um', () => {
    expect(saved(empty, bank({ closingDay: '', dueDay: '' })).banks[0].cycle).toBeUndefined()
    expect(message(bank({ dueDay: '' }))).toContain('Preencha')
    expect(message(bank({ dueDay: '32' }))).toContain('1 a 31')
    expect(message(bank({ closingDay: 'dez' }))).toContain('1 a 31')
  })
  it('sugere uma cor livre', () => expect(openForm(empty, 'bank').color).toBe('#FF4D4D'))
  it('editar mantém o mesmo cadastro', () => {
    const data = saved(empty, bank())
    const next = saved(data, { ...openForm(data, 'bank', data.banks[0].id), name: 'Cometa 2' })
    expect(next.banks.map((b) => b.name)).toEqual(['Cometa 2'])
  })
})

describe('correção de um mês', () => {
  it('vale só no mês corrigido e some ao voltar ao padrão', () => {
    const form = correct(bank(), '2026-12', 'due', '2026-12-22')
    expect(monthDates(form, '2026-12')).toMatchObject({ due: '2026-12-22', closing: '2026-12-14', corrected: true })
    expect(monthDates(form, '2027-01')).toMatchObject({ corrected: false })
    expect(saved(empty, form).banks[0].overrides).toEqual({ '2026-12': { due: '2026-12-22' } })
    expect(correct(form, '2026-12', 'due', '2026-12-21').overrides).toEqual({})
    expect(clearCorrection(form, '2026-12').overrides).toEqual({})
  })
  it('recusa vencimento antes do fechamento e fechamento fora do mês', () => {
    expect(message(correct(bank(), '2026-12', 'due', '2026-12-10'))).toContain('Dez/2026')
    expect(message(correct(bank(), '2026-12', 'closing', '2026-11-14'))).toContain('Dez/2026')
  })
})

describe('remoção', () => {
  it('não remove quem tem compras nem a última pessoa', () => {
    const data = exampleData('2026-11-25')
    expect(removeItem(data, openForm(data, 'person', 'ana'))).toMatchObject({ ok: false })
    expect(removeItem(empty, openForm(empty, 'person', 'eu'))).toMatchObject({ ok: false })
  })
  it('remove o último banco sem compras', () => {
    const data = saved(empty, bank())
    const result = removeItem(data, openForm(data, 'bank', data.banks[0].id))
    expect(result.ok && result.data.banks).toEqual([])
  })
  it('remove quem não está em uso', () => {
    const data = saved(empty, { ...openForm(empty, 'person'), name: 'Ana' })
    const result = removeItem(data, openForm(data, 'person', data.people[1].id))
    expect(result.ok && result.data.people).toHaveLength(1)
  })
})
