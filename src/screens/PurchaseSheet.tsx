import { useState } from 'react'
import type { AppData } from '../data/appData.ts'
import { dayLabel } from '../domain/dates.ts'
import type { Entry } from '../domain/invoice.ts'
import { formatCents } from '../domain/money.ts'
import { isPaid, remaining, type Scope } from '../domain/purchase.ts'
import { Sheet } from '../ui/Sheet.tsx'
import { paymentLine } from './actions.ts'
import { DeleteConfirm } from './DeleteConfirm.tsx'
import styles from './PurchaseSheet.module.css'

interface Props {
  data: AppData
  entry: Entry
  onEdit: () => void
  onAbate: () => void
  onPayOrReopen: () => void
  onRemovePayment: (index: number) => void
  onDelete: (scope: Scope) => void
  onClose: () => void
}

/** Opções de uma linha da fatura. */
export function PurchaseSheet({ data, entry, onEdit, onAbate, onPayOrReopen, onRemovePayment, onDelete, onClose }: Props) {
  const [mode, setMode] = useState<'main' | 'history' | 'delete'>('main')
  const paid = isPaid(entry.share)
  const purchase = data.purchases.find((p) => p.id === entry.purchaseId)!
  const person = data.people.find((p) => p.id === entry.personId)?.name ?? '?'
  const bank = data.banks.find((b) => b.id === entry.bankId)?.name ?? '?'
  const situation = paid ? 'paga' : `falta ${formatCents(remaining(entry.share))}`

  return (
    <Sheet title={entry.name} onClose={onClose}>
      <span className={styles.info}>
        {person} · {bank} · {dayLabel(entry.date)} · {situation} · total {formatCents(entry.share.cents)}
      </span>

      {mode === 'main' && (
        <>
          {!paid && (
            <>
              <button type="button" className={styles.opcao} onClick={onEdit}>
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
                  <path d="M4 20h4L19 9l-4-4L4 16z" />
                </svg>
                Editar
              </button>
              <button type="button" className={styles.opcao} onClick={onAbate}>
                Abater parte
              </button>
            </>
          )}
          <button type="button" className={styles.principal} onClick={onPayOrReopen}>
            {paid ? 'Reabrir' : 'Marcar pago'}
          </button>
          {paid && <span className={styles.info}>Para editar, reabra a compra.</span>}
          <button type="button" className={styles.opcao} onClick={() => setMode('history')}>
            Histórico de abatimentos ({entry.share.payments.length})
          </button>
          <button type="button" className={styles.excluir} onClick={() => setMode('delete')}>
            Excluir
          </button>
        </>
      )}

      {mode === 'history' && (
        <>
          {entry.share.payments.length === 0 && <span>Nenhum abatimento ainda.</span>}
          {entry.share.payments.map((payment, index) => (
            <div key={index} className={styles.abatimento}>
              <span>{paymentLine(payment)}</span>
              <button type="button" onClick={() => onRemovePayment(index)}>
                Remover
              </button>
            </div>
          ))}
          <button type="button" className={styles.opcao} onClick={() => setMode('main')}>
            ‹ Voltar
          </button>
        </>
      )}

      {mode === 'delete' && (
        <DeleteConfirm data={data} purchase={purchase} entry={entry} onDelete={onDelete} onCancel={() => setMode('main')} />
      )}
    </Sheet>
  )
}
