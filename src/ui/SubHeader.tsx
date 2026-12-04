import styles from './SubHeader.module.css'
import ui from './ui.module.css'

/** Topo das telas internas. */
export function SubHeader({ title, back = 'Voltar', onBack }: { title: string; back?: string; onBack: () => void }) {
  return (
    <header className={styles.topo}>
      <button type="button" className={ui.botao} onClick={onBack}>
        ‹ {back}
      </button>
      <h1>{title}</h1>
    </header>
  )
}
