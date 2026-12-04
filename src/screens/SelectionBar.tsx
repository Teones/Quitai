import { useState } from 'react'
import { formatCents, type Cents } from '../domain/money.ts'
import ui from '../ui/ui.module.css'
import { abatePreview } from './actions.ts'
import type { Row } from './homeView.ts'
import styles from './SelectionBar.module.css'

interface Props {
  /** As linhas marcadas; nunca vazio. */
  rows: Row[]
  paidView: boolean
  abateOpen: boolean
  onToggleAbate: () => void
  onPay: () => void
  onAbate: (cents: Cents) => void
  onCancel: () => void
}

export function SelectionBar({ rows, paidView, abateOpen, onToggleAbate, onPay, onAbate, onCancel }: Props) {
  const [text, setText] = useState('')
  let total = 0
  for (const row of rows) total += row.value
  const people = Array.from(new Set(rows.map((r) => r.person))).join(', ')
  const canAbate = !paidView && rows.length === 1
  const preview = abatePreview(text, rows[0].value)

  function confirm() {
    if (preview.cents !== null) onAbate(preview.cents)
  }

  return (
    <div className={styles.barra}>
      <div className={styles.resumo}>
        <span>
          <strong>{formatCents(total)}</strong>
          <small>
            {rows.length} selecionada(s) · {people}
          </small>
        </span>
        <button type="button" className={styles.cancelar} onClick={onCancel}>
          Cancelar
        </button>
      </div>
      <div className={styles.acoes}>
        {canAbate && (
          <button type="button" className={styles.abater} onClick={onToggleAbate}>
            Abater parte
          </button>
        )}
        <button type="button" className={styles.pagar} onClick={onPay}>
          {paidView ? 'Reabrir' : 'Marcar pago'}
        </button>
      </div>
      {canAbate && abateOpen && (
        <>
          <div className={styles.acoes}>
            <input
              className={styles.valor}
              inputMode="decimal"
              placeholder="Abater R$..."
              aria-label="Valor a abater"
              autoFocus
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') confirm()
              }}
            />
            <button type="button" className={`${ui.primario} ${styles.confirmar}`} disabled={preview.cents === null} onClick={confirm}>
              Confirmar
            </button>
          </div>
          <span className={styles.mensagem}>{preview.message}</span>
        </>
      )}
    </div>
  )
}
