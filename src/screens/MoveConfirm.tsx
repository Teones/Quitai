import { Logo } from '../ui/Logo.tsx'
import styles from './Login.module.css'

interface Props {
  warning: string
  backupLabel: string
  confirmLabel: string
  onBackup: () => void
  onConfirm: () => void
  onBack: () => void
}

/** Confirmação antes de apagar um dos lados, com a oferta de backup. */
export function MoveConfirm({ warning, backupLabel, confirmLabel, onBackup, onConfirm, onBack }: Props) {
  return (
    <main className={`${styles.entrada} rolagem`}>
      <Logo size="media" />
      <h1>Tem certeza?</h1>
      <p className={styles.atencao}>{warning}</p>
      <button type="button" className={styles.semConta} onClick={onBackup}>
        {backupLabel}
      </button>
      <button type="button" className={styles.apagar} onClick={onConfirm}>
        {confirmLabel}
      </button>
      <button type="button" className={styles.semConta} onClick={onBack}>
        Voltar
      </button>
    </main>
  )
}
