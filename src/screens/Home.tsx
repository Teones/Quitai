import { useCallback, useState } from 'react'
import type { AppData } from '../data/appData.ts'
import type { Status } from '../data/status.ts'
import { addMonths, monthLabel, type IsoDate } from '../domain/dates.ts'
import { entriesIn } from '../domain/invoice.ts'
import { formatCents, type Cents } from '../domain/money.ts'
import { abate, markPaid, removePayment, reopen, type AccountRef } from '../domain/payments.ts'
import { isPaid, type Purchase, type Scope } from '../domain/purchase.ts'
import ui from '../ui/ui.module.css'
import { deletePurchase } from './actions.ts'
import { FilterSheet } from './FilterSheet.tsx'
import styles from './Home.module.css'
import { homeView, type HomeFilters, type Row } from './homeView.ts'
import type { Editing } from './PurchaseEditor.tsx'
import { PurchaseList } from './PurchaseList.tsx'
import { PurchaseSheet } from './PurchaseSheet.tsx'
import { SelectionBar } from './SelectionBar.tsx'

export type SubScreen = 'settings' | 'newBank' | 'new' | 'simulate'

interface Props {
  data: AppData
  status: Status
  today: IsoDate
  filters: HomeFilters
  onFilters: (change: Partial<HomeFilters>) => void
  onOpen: (screen: SubScreen) => void
  onEdit: (editing: Editing) => void
  /** Grava as compras alteradas, com a opção de desfazer. */
  onPurchases: (purchases: Purchase[], text: string) => void
  onClearUndo: () => void
}

export function Home({ data, status, today, filters, onFilters, onOpen, onEdit, onPurchases, onClearUndo }: Props) {
  const [sheet, setSheet] = useState(false)
  const closeSheet = useCallback(() => setSheet(false), [])
  const [menu, setMenu] = useState<AccountRef | null>(null)
  const closeMenu = useCallback(() => setMenu(null), [])
  const [selected, setSelected] = useState<string[]>([])
  const [abateOpen, setAbateOpen] = useState(false)

  const view = homeView(data, filters, today)
  const late = view.late
  const person = data.people.find((p) => p.id === filters.personId)
  const bank = data.banks.find((b) => b.id === filters.bankId)
  const picked = view.rows.filter((r) => selected.includes(r.id))
  const menuEntry = entriesIn(data.purchases, view.month).find(
    (e) => menu && e.purchaseId === menu.purchaseId && e.key === menu.key && e.personId === menu.personId,
  )

  function clearSelection() {
    setSelected([])
    setAbateOpen(false)
  }

  /** Mudar filtro, busca, aba ou fatura limpa a seleção. */
  function changeFilters(change: Partial<HomeFilters>) {
    clearSelection()
    if (change.month !== undefined) onClearUndo()
    onFilters(change)
  }

  function toggle(row: Row) {
    onClearUndo()
    setAbateOpen(false)
    if (selected.includes(row.id)) setSelected(selected.filter((id) => id !== row.id))
    else setSelected([...selected, row.id])
  }

  function openMenu(row: Row) {
    onClearUndo()
    setMenu(row.account)
  }

  function change(purchases: Purchase[], text: string) {
    clearSelection()
    onPurchases(purchases, text)
  }

  function payOrReopen(accounts: AccountRef[], isPaidAlready: boolean) {
    if (isPaidAlready) change(reopen(data.purchases, accounts), 'Reaberto')
    else change(markPaid(data.purchases, accounts, today), 'Pagamento marcado')
  }

  function abateAccount(account: AccountRef, cents: Cents) {
    change(abate(data.purchases, account, cents, today), `Abatido ${formatCents(cents)}`)
  }

  function abateFromMenu(account: AccountRef) {
    setMenu(null)
    onFilters({ paid: false })
    setSelected([`${account.purchaseId}/${account.key}/${account.personId}`])
    setAbateOpen(true)
  }

  function removeFromHistory(account: AccountRef, index: number) {
    change(removePayment(data.purchases, account, index), 'Abatimento removido')
  }

  function remove(account: AccountRef, scope: Scope) {
    setMenu(null)
    change(deletePurchase(data.purchases, account.purchaseId, account.key, scope), 'Compra excluída')
  }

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
        <button type="button" className={styles.seta} aria-label="Fatura anterior" onClick={() => changeFilters({ month: addMonths(view.month, -1) })}>
          ‹
        </button>
        <div className={styles.mes}>
          <span style={{ color: view.isCurrent ? 'var(--ok)' : undefined }}>Fatura de {monthLabel(view.month)}</span>
          {view.isCurrent ? (
            <span className={styles.selo}>ATUAL</span>
          ) : (
            <button type="button" className={styles.voltar} onClick={() => changeFilters({ month: null })}>
              Voltar pra atual
            </button>
          )}
        </div>
        <button type="button" className={styles.seta} aria-label="Próxima fatura" onClick={() => changeFilters({ month: addMonths(view.month, 1) })}>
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
          onClick={() => changeFilters({ month: late.month, paid: false, query: '', personId: '', bankId: '' })}
        >
          {formatCents(late.total)} em atraso ›
        </button>
      )}

      <div className={styles.abas}>
        <button type="button" aria-pressed={!filters.paid} onClick={() => changeFilters({ paid: false })}>
          Em aberto ({view.openCount})
        </button>
        <button type="button" aria-pressed={filters.paid} onClick={() => changeFilters({ paid: true })}>
          Pagos ({view.paidCount})
        </button>
      </div>

      <div className={styles.busca}>
        <input type="search" aria-label="Buscar compra" placeholder="Buscar compra" value={filters.query} onChange={(e) => changeFilters({ query: e.target.value })} />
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
            <button type="button" style={{ borderColor: person.color }} aria-label={`Remover filtro ${person.name}`} onClick={() => changeFilters({ personId: '' })}>
              {person.name} ✕
            </button>
          )}
          {bank && (
            <button type="button" style={{ borderColor: bank.color }} aria-label={`Remover filtro ${bank.name}`} onClick={() => changeFilters({ bankId: '' })}>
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
        <PurchaseList rows={view.rows} selected={selected} onToggle={toggle} onMenu={openMenu} />
      </main>

      {picked.length === 0 && (
        <footer className={styles.rodape}>
          <button type="button" className={ui.primario} onClick={() => onOpen('new')}>
            + Novo gasto
          </button>
        </footer>
      )}
      {picked.length > 0 && (
        <SelectionBar
          key={picked.map((r) => r.id).join()}
          rows={picked}
          paidView={filters.paid}
          abateOpen={abateOpen}
          onToggleAbate={() => setAbateOpen(!abateOpen)}
          onPay={() => payOrReopen(picked.map((r) => r.account), filters.paid)}
          onAbate={(cents) => abateAccount(picked[0].account, cents)}
          onCancel={clearSelection}
        />
      )}

      {sheet && <FilterSheet data={data} filters={filters} onChange={changeFilters} onClose={closeSheet} />}
      {menuEntry && (
        <PurchaseSheet
          data={data}
          entry={menuEntry}
          onEdit={() => onEdit({ purchaseId: menuEntry.purchaseId, key: menuEntry.key })}
          onAbate={() => abateFromMenu(menuEntry)}
          onPayOrReopen={() => {
            setMenu(null)
            payOrReopen([menuEntry], isPaid(menuEntry.share))
          }}
          onRemovePayment={(index) => removeFromHistory(menuEntry, index)}
          onDelete={(scope) => remove(menuEntry, scope)}
          onClose={closeMenu}
        />
      )}
    </>
  )
}
