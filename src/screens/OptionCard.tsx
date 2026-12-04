import { entryValue } from '../domain/invoice.ts'
import { formatCents, type Cents } from '../domain/money.ts'
import ui from '../ui/ui.module.css'
import { optionInfo, optionLine, type Option } from './simulate.ts'
import styles from './SimulateScreen.module.css'

interface Props {
  option: Option
  available: Cents
  open: boolean
  onToggle: () => void
  onUse: () => void
}

/** Uma sugestão, em gaveta que abre para mostrar as compras. */
export function OptionCard({ option, available, open, onToggle, onUse }: Props) {
  return (
    <div className={styles.opcao}>
      <button type="button" className={styles.cabecalho} aria-expanded={open} onClick={onToggle}>
        <span>
          <strong>{formatCents(option.sum)}</strong>
          <small>{optionInfo(option, available)}</small>
        </span>
        <span className={styles.seta}>{open ? '▴' : '▾'}</span>
      </button>
      {open && (
        <div className={styles.compras}>
          {option.items.map((entry) => (
            <div key={`${entry.purchaseId}/${entry.key}`}>
              <span>{optionLine(entry)}</span>
              <span>{formatCents(entryValue(entry))}</span>
            </div>
          ))}
          <button type="button" className={ui.primario} onClick={onUse}>
            Marcar estas como pagas
          </button>
        </div>
      )}
    </div>
  )
}
