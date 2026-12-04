import { addMonths, monthLabel, type Month } from '../domain/dates.ts'
import styles from './InvoiceNav.module.css'

interface Props {
  month: Month
  isCurrent: boolean
  /** null volta a acompanhar a fatura atual. */
  onMonth: (month: Month | null) => void
}

export function InvoiceNav({ month, isCurrent, onMonth }: Props) {
  return (
    <nav className={styles.fatura}>
      <button type="button" className={styles.seta} aria-label="Fatura anterior" onClick={() => onMonth(addMonths(month, -1))}>
        ‹
      </button>
      <div className={styles.mes}>
        <span style={{ color: isCurrent ? 'var(--ok)' : undefined }}>Fatura de {monthLabel(month)}</span>
        {isCurrent && <span className={styles.selo}>ATUAL</span>}
        {!isCurrent && (
          <button type="button" className={styles.voltar} onClick={() => onMonth(null)}>
            Voltar pra atual
          </button>
        )}
      </div>
      <button type="button" className={styles.seta} aria-label="Próxima fatura" onClick={() => onMonth(addMonths(month, 1))}>
        ›
      </button>
    </nav>
  )
}
