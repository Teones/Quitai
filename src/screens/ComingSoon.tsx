import ui from '../ui/ui.module.css'
import styles from './ComingSoon.module.css'

/** Tela ainda não construída. */
export function ComingSoon({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <>
      <header className={styles.topo}>
        <button type="button" className={ui.botao} onClick={onBack}>
          ‹ Voltar
        </button>
        <h1>{title}</h1>
      </header>
      <main className={styles.corpo}>Esta tela ainda será construída.</main>
    </>
  )
}
