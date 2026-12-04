import { addMonths, dayLabel, monthLabel, type IsoDate, type Month } from '../domain/dates.ts'
import ui from '../ui/ui.module.css'
import type { monthDates } from './itemForm.ts'
import styles from './Settings.module.css'

interface Props {
  month: Month
  dates: NonNullable<ReturnType<typeof monthDates>>
  /** Meses que já têm correção. */
  corrected: Month[]
  onMonth: (month: Month) => void
  onDate: (field: 'closing' | 'due', date: IsoDate) => void
  onClear: () => void
}

export function MonthCorrection({ month, dates, corrected, onMonth, onDate, onClear }: Props) {
  return (
    <section className={styles.correcao}>
      <strong>Corrigir um mês</strong>
      <div className={styles.mes}>
        <button type="button" className={ui.botao} aria-label="Mês anterior" onClick={() => onMonth(addMonths(month, -1))}>
          ‹
        </button>
        <span>Fatura de {monthLabel(month)}</span>
        <button type="button" className={ui.botao} aria-label="Próximo mês" onClick={() => onMonth(addMonths(month, 1))}>
          ›
        </button>
      </div>
      <div className={styles.dias}>
        <label>
          <span className={ui.rotulo}>Fecha em</span>
          <input type="date" className={styles.data} value={dates.closing} onChange={(e) => onDate('closing', e.target.value)} />
        </label>
        <label>
          <span className={ui.rotulo}>Vence em</span>
          <input type="date" className={styles.data} value={dates.due} onChange={(e) => onDate('due', e.target.value)} />
        </label>
      </div>
      {dates.corrected && (
        <button type="button" className={ui.botao} onClick={onClear}>
          Voltar ao padrão ({dayLabel(dates.defaults.closing)} e {dayLabel(dates.defaults.due)})
        </button>
      )}
      {!dates.corrected && <span className={ui.rotulo}>Datas calculadas pelos dias acima.</span>}
      {corrected.length > 0 && (
        <div className={styles.corrigidos}>
          <span className={ui.rotulo}>Corrigidos:</span>
          {corrected.map((m) => (
            <button key={m} type="button" className={ui.botao} onClick={() => onMonth(m)}>
              {monthLabel(m)}
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
