import { describe, expect, it } from 'vitest'
import { initialData } from '../data/appData.ts'
import { exampleData } from '../data/example.ts'
import { homeView, noFilters } from './homeView.ts'

const today = '2026-11-25'
const data = exampleData(today)

describe('tela inicial', () => {
  it('app vazio: sem linhas, sem total e sem atraso', () => {
    expect(homeView(initialData(), noFilters, today)).toMatchObject({ month: '2026-11', due: 0, late: null, rows: [] })
  })
  it('acompanha a fatura atual e soma o que falta', () => {
    const view = homeView(data, noFilters, today)
    expect(view).toMatchObject({ month: '2026-11', isCurrent: true, openCount: 6, paidCount: 1 })
    expect(view.due).toBe(9900 + 12490 + 3600 + 3600 + 1275 + 6735)
  })
  it('avisa o atraso e marca as linhas vencidas, inclusive da fatura atual', () => {
    const view = homeView(data, noFilters, today)
    expect(view.late?.month).toBe('2026-10')
    expect(view.rows.filter((r) => r.late).map((r) => r.name).sort()).toEqual(['Academia', 'Passagem', 'Pizza', 'Pizza'])
    expect(homeView(data, { ...noFilters, month: '2026-10' }, today).late).toBeNull()
  })
  it('o filtro muda a lista, mas não o total da fatura', () => {
    const view = homeView(data, { ...noFilters, personId: 'ana' }, today)
    expect(view.filtering).toBe(true)
    expect(view.filteredTotal).toBe(3600 + 6735)
    expect(view.due).toBe(homeView(data, noFilters, today).due)
    expect(view.rows[0].details).toBe('11/11 · Aurora · dividida')
    expect(view.rows[1].details).toBe('09/11 · Aurora · abatido R$ 60,00 de R$ 127,35')
  })
})
