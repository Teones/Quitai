import { Logo } from './Logo.tsx'
import styles from './SubHeader.module.css'
import ui from './ui.module.css'

/** Topo das telas internas. */
export function SubHeader({ title, back = 'Voltar', onBack }: { title: string; back?: string; onBack: () => void }) {
  return (
    <header className={styles.topo}>
      <div className={styles.barra}>
        <button type="button" className={`${ui.botao} ${styles.voltar}`} onClick={onBack}>
          ‹ {back}
        </button>
        <Logo size="pequena" />
      </div>
      <h1>{title}</h1>
    </header>
  )
}
