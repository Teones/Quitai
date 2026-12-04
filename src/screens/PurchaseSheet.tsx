import { Sheet } from '../ui/Sheet.tsx'
import styles from './PurchaseSheet.module.css'

interface Props {
  name: string
  info: string
  onEdit: () => void
  onClose: () => void
}

/** Opções de uma linha da fatura. */
export function PurchaseSheet({ name, info, onEdit, onClose }: Props) {
  return (
    <Sheet title={name} onClose={onClose}>
      <span className={styles.info}>{info}</span>
      <button type="button" className={styles.opcao} onClick={onEdit}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
          <path d="M4 20h4L19 9l-4-4L4 16z" />
        </svg>
        Editar
      </button>
    </Sheet>
  )
}
