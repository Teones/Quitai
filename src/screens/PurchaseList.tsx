import { formatCents } from '../domain/money.ts'
import type { Row } from './homeView.ts'
import styles from './PurchaseList.module.css'

interface Props {
  rows: Row[]
  selected: string[]
  onToggle: (row: Row) => void
  onMenu: (row: Row) => void
}

export function PurchaseList({ rows, selected, onToggle, onMenu }: Props) {
  return (
    <ul className={styles.lista}>
      {rows.map((row) => {
        const on = selected.includes(row.id)
        let style = styles.linha
        if (row.paid) style = styles.paga
        if (on) style = styles.marcada
        return (
          <li key={row.id} className={style}>
            <button type="button" className={styles.conta} aria-pressed={on} onClick={() => onToggle(row)}>
              <span className={styles.caixa} style={{ borderColor: row.color, background: on ? row.color : 'transparent' }} />
              <span className={styles.texto}>
                <strong>{row.name}</strong>
                <span>
                  <span style={{ color: row.color }}>{row.person}</span> · {row.details}
                  {row.late && <em> · atrasada</em>}
                </span>
              </span>
              <span className={styles.valor}>
                <strong>{formatCents(row.value)}</strong>
                {row.paid && <span className={styles.selo}>Pago</span>}
              </span>
            </button>
            <button type="button" className={styles.opcoes} aria-label={`Opções de ${row.name}`} onClick={() => onMenu(row)}>
              ⋮
            </button>
          </li>
        )
      })}
    </ul>
  )
}
