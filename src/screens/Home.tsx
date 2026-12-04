import { useCallback, useState } from 'react'
import type { AppData } from '../data/appData.ts'
import type { Status } from '../data/status.ts'
import { addMonths, monthLabel, type IsoDate } from '../domain/dates.ts'
import { formatCents } from '../domain/money.ts'
import ui from '../ui/ui.module.css'
import { FilterSheet } from './FilterSheet.tsx'
import styles from './Home.module.css'
import { homeView, type HomeFilters } from './homeView.ts'
import type { Editing } from './PurchaseEditor.tsx'
import { PurchaseSheet } from './PurchaseSheet.tsx'

export type SubScreen = 'settings' | 'newBank' | 'new' | 'simulate'

type Row = ReturnType<typeof homeView>['rows'][number]

interface Props {
  data: AppData
  status: Status
  today: IsoDate
  filters: HomeFilters
  onFilters: (change: Partial<HomeFilters>) => void
  onOpen: (screen: SubScreen) => void
  onEdit: (editing: Editing) => void
}

export function Home({ data, status, today, filters, onFilters, onOpen, onEdit }: Props) {
  const [sheet, setSheet] = useState(false)
  const closeSheet = useCallback(() => setSheet(false), [])
  const [menu, setMenu] = useState<Row | null>(null)
  const closeMenu = useCallback(() => setMenu(null), [])
  const view = homeView(data, filters, today)
  const late = view.late
  const person = data.people.find((p) => p.id === filters.personId)
  const bank = data.banks.find((b) => b.id === filters.bankId)

  return (
    <>
      <header className={styles.topo}>
        <div className={styles.titulo}>
          <h1>Meus gastos</h1>
          <span role="status" style={{ color: status.color }}>
            {status.text}
          </span>
        </div>
        <button type="button" className={ui.icone} aria-label="Ajustes do app" onClick={() => onOpen('settings')}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
            <circle cx="16" cy="7" r="2" />
            <circle cx="10" cy="17" r="2" />
          </svg>
        </button>
      </header>

      <nav className={styles.fatura}>
        <button type="button" className={styles.seta} aria-label="Fatura anterior" onClick={() => onFilters({ month: addMonths(view.month, -1) })}>
          ‹
        </button>
        <div className={styles.mes}>
          <span style={{ color: view.isCurrent ? 'var(--ok)' : undefined }}>Fatura de {monthLabel(view.month)}</span>
          {view.isCurrent ? (
            <span className={styles.selo}>ATUAL</span>
          ) : (
            <button type="button" className={styles.voltar} onClick={() => onFilters({ month: null })}>
              Voltar pra atual
            </button>
          )}
        </div>
        <button type="button" className={styles.seta} aria-label="Próxima fatura" onClick={() => onFilters({ month: addMonths(view.month, 1) })}>
          ›
        </button>
      </nav>

      <div className={styles.total}>
        <span>Falta pagar</span>
        <strong>{formatCents(view.due)}</strong>
        <button type="button" className={styles.calculadora} aria-label="Quanto dá pra pagar" onClick={() => onOpen('simulate')}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <rect x="5" y="3" width="14" height="18" rx="3" />
            <path d="M9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01" />
          </svg>
        </button>
      </div>

      {late && (
        <button
          type="button"
          className={styles.atraso}
          onClick={() => onFilters({ month: late.month, paid: false, query: '', personId: '', bankId: '' })}
        >
          {formatCents(late.total)} em atraso ›
        </button>
      )}

      <div className={styles.abas}>
        <button type="button" aria-pressed={!filters.paid} onClick={() => onFilters({ paid: false })}>
          Em aberto ({view.openCount})
        </button>
        <button type="button" aria-pressed={filters.paid} onClick={() => onFilters({ paid: true })}>
          Pagos ({view.paidCount})
        </button>
      </div>

      <div className={styles.busca}>
        <input type="search" aria-label="Buscar compra" placeholder="Buscar compra" value={filters.query} onChange={(e) => onFilters({ query: e.target.value })} />
        <button type="button" className={ui.botao} onClick={() => setSheet(true)}>
          Filtros{filters.personId || filters.bankId ? ' •' : ''}
        </button>
      </div>

      {view.filtering && (
        <div className={styles.filtrando}>
          <span>
            {view.rows.length} resultado(s) · {formatCents(view.filteredTotal)}
          </span>
          {person && (
            <button type="button" style={{ borderColor: person.color }} aria-label={`Remover filtro ${person.name}`} onClick={() => onFilters({ personId: '' })}>
              {person.name} ✕
            </button>
          )}
          {bank && (
            <button type="button" style={{ borderColor: bank.color }} aria-label={`Remover filtro ${bank.name}`} onClick={() => onFilters({ bankId: '' })}>
              {bank.name} ✕
            </button>
          )}
        </div>
      )}

      <main className={styles.lista}>
        {data.banks.length === 0 && (
          <div className={styles.aviso}>
            <strong>Cadastre um banco para começar</strong>
            <p>Os dados ficam só neste aparelho. Se limpar o navegador ou perder o aparelho, eles se perdem.</p>
            <button type="button" className={ui.primario} onClick={() => onOpen('newBank')}>
              Cadastrar banco
            </button>
          </div>
        )}
        {data.banks.length > 0 && view.rows.length === 0 && <p className={styles.vazio}>Nada por aqui.</p>}
        <ul>
          {view.rows.map((row) => (
            <li key={row.id}>
              <span className={styles.marca} style={{ background: row.color }} />
              <div>
                <strong>{row.name}</strong>
                <span>
                  <span style={{ color: row.color }}>{row.person}</span> · {row.details}
                  {row.late && <em> · atrasada</em>}
                </span>
              </div>
              <strong>{formatCents(row.value)}</strong>
              <button type="button" className={styles.opcoes} aria-label={`Opções de ${row.name}`} onClick={() => setMenu(row)}>
                ⋮
              </button>
            </li>
          ))}
        </ul>
      </main>

      <footer className={styles.rodape}>
        <button type="button" className={ui.primario} onClick={() => onOpen('new')}>
          + Novo gasto
        </button>
      </footer>

      {sheet && <FilterSheet data={data} filters={filters} onChange={onFilters} onClose={closeSheet} />}
      {menu && (
        <PurchaseSheet
          name={menu.name}
          info={`${menu.person} · ${menu.details} · ${formatCents(menu.value)}`}
          onEdit={() => onEdit({ purchaseId: menu.purchaseId, key: menu.key })}
          onClose={closeMenu}
        />
      )}
    </>
  )
}
