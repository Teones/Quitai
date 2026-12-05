import { Logo } from '../ui/Logo.tsx'
import ui from '../ui/ui.module.css'
import styles from './Login.module.css'

/** Quando a conta não abre. */
export function CloudProblem({ text, onLeave }: { text: string; onLeave: () => void }) {
  return (
    <main className={`${styles.entrada} rolagem`}>
      <Logo size="media" />
      <p role="alert">{text}</p>
      <button type="button" className={ui.primario} onClick={() => location.reload()}>
        Tentar de novo
      </button>
      <span className={styles.aviso}>Sair apaga a cópia da conta neste aparelho, inclusive o que ainda não tenha sido enviado.</span>
      <button type="button" className={styles.semConta} onClick={onLeave}>
        Sair da conta
      </button>
    </main>
  )
}
