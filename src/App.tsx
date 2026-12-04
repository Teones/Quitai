import styles from './App.module.css'

export function App() {
  return (
    <main className={styles.tela}>
      <img src="/icone.svg" alt="" width={96} height={96} />
      <h1 className={styles.nome}>
        quita<span className={styles.destaque}>í</span>
      </h1>
    </main>
  )
}
