import { useCallback, useState } from 'react'
import type { Account } from './account/useAccount.ts'
import type { AppData } from './data/appData.ts'
import type { Status } from './data/status.ts'
import { useToday } from './data/useToday.ts'
import { currentInvoice } from './domain/cycle.ts'
import type { Month } from './domain/dates.ts'
import type { Entry } from './domain/invoice.ts'
import { markPaid } from './domain/payments.ts'
import type { Purchase } from './domain/purchase.ts'
import { revert } from './domain/revert.ts'
import { chargeFor } from './screens/charge.ts'
import { ChargeScreen } from './screens/ChargeScreen.tsx'
import { Home, type SubScreen } from './screens/Home.tsx'
import { noFilters, type HomeFilters } from './screens/homeView.ts'
import { PurchaseEditor, type Editing } from './screens/PurchaseEditor.tsx'
import { Settings } from './screens/Settings.tsx'
import { SimulateScreen } from './screens/SimulateScreen.tsx'
import { UndoToast } from './ui/UndoToast.tsx'

interface Undo {
  id: number
  text: string
  /** As compras antes e depois da ação. */
  before: Purchase[]
  after: Purchase[]
}

interface Props {
  data: AppData
  update: (change: (data: AppData) => AppData) => void
  status: Status
  account: Account
  /** Sai da conta; devolve false se há algo por enviar. */
  onLeave: (discardUnsent: boolean) => Promise<boolean>
  onDelete?: () => Promise<void>
}

export function Screens({ data, update, status, account, onLeave, onDelete }: Props) {
  const cloud = account.user !== null
  const today = useToday()
  const [screen, setScreen] = useState<SubScreen | null>(null)
  const [filters, setFilters] = useState<HomeFilters>(noFilters)
  const [editing, setEditing] = useState<Editing | null>(null)
  const [undo, setUndo] = useState<Undo | null>(null)
  const clearUndo = useCallback(() => setUndo(null), [])

  function back() {
    setScreen(null)
    setEditing(null)
  }

  function openScreen(next: SubScreen) {
    clearUndo()
    setScreen(next)
  }

  function openEditor(next: Editing) {
    clearUndo()
    setEditing(next)
  }

  function changePurchases(purchases: Purchase[], text: string) {
    setUndo({ id: Date.now(), text, before: data.purchases, after: purchases })
    update((d) => ({ ...d, purchases }))
  }

  function undoLast(last: Undo) {
    update((d) => ({ ...d, purchases: revert(d.purchases, last.before, last.after) }))
    clearUndo()
  }

  function changeSettings(next: AppData) {
    // Desfazer depois disto poderia trazer uma compra de quem foi removido.
    clearUndo()
    update(() => next)
    // Um filtro não pode apontar para quem foi removido.
    setFilters((f) => {
      const personExists = next.people.some((p) => p.id === f.personId)
      const bankExists = next.banks.some((b) => b.id === f.bankId)
      return { ...f, personId: personExists ? f.personId : '', bankId: bankExists ? f.bankId : '' }
    })
  }

  function restoreData(next: AppData) {
    clearUndo()
    update(() => next)
    setFilters(noFilters)
  }

  function paySuggestion(entries: Entry[]) {
    changePurchases(markPaid(data.purchases, entries, today), 'Pagamento marcado')
    // Mostra o que acabou de ser pago.
    setFilters((f) => ({ ...noFilters, month: f.month, paid: true }))
    back()
  }

  function savePurchase(next: AppData, invoice: Month) {
    changePurchases(next.purchases, editing ? 'Compra alterada' : 'Gasto salvo')
    // Mostra a fatura onde a compra entrou.
    const month = invoice === currentInvoice(next.banks, today) ? null : invoice
    setFilters((f) => ({ ...f, month, paid: false }))
    back()
  }

  if (screen === 'settings' || screen === 'newBank') {
    return (
      <Settings
        data={data}
        status={status}
        account={account}
        onLeave={onLeave}
        onDelete={onDelete}
        today={today}
        startWithBank={screen === 'newBank'}
        onChange={changeSettings}
        onRestore={restoreData}
        onBack={back}
      />
    )
  }
  if (screen === 'new' || editing) {
    return <PurchaseEditor data={data} today={today} editing={editing} onSave={savePurchase} onCancel={back} />
  }
  if (screen === 'simulate') {
    return (
      <SimulateScreen
        data={data}
        today={today}
        month={filters.month}
        onMonth={(month) => setFilters((f) => ({ ...f, month }))}
        onPay={paySuggestion}
        onBack={back}
      />
    )
  }
  if (screen === 'charge') {
    const month = filters.month ?? currentInvoice(data.banks, today)
    const charge = chargeFor(data, month, filters.personId, filters.bankId)
    if (charge) return <ChargeScreen text={charge.text} onBack={back} />
  }

  return (
    <>
      <Home
        data={data}
        status={status}
        cloud={cloud}
        today={today}
        filters={filters}
        onFilters={(change) => setFilters((f) => ({ ...f, ...change }))}
        onOpen={openScreen}
        onEdit={openEditor}
        onPurchases={changePurchases}
        onClearUndo={clearUndo}
      />
      {undo && <UndoToast key={undo.id} text={undo.text} onUndo={() => undoLast(undo)} onDismiss={clearUndo} />}
    </>
  )
}
