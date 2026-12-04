import type { Account } from '../account/useAccount.ts'
import styles from './Login.module.css'

/** Botão do Google com os avisos que precisam ser lidos antes de entrar. */
export function LoginButton({ account }: { account: Account }) {
  let label = 'Entrar com Google'
  if (account.state === 'loading') label = 'Carregando…'
  if (account.busy) label = 'Entrando…'

  return (
    <>
      <button type="button" className={styles.google} disabled={account.busy || account.state !== 'ready'} onClick={account.signIn}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c1-5 5-7 8-7s7 2 8 7" />
        </svg>
        {label}
      </button>
      {account.message && (
        <span role="alert" className={styles.erro}>
          {account.message}
        </span>
      )}
      {account.state === 'failed' && <span className={styles.erro}>O login não carregou. Confira a internet e abra o app de novo.</span>}
      <span className={styles.aviso}>
        O dono deste app consegue ver, pelo console do Firebase, o que for guardado na nuvem. Com a conta, o que você lançar vai para a nuvem. Se este aparelho já tiver dados, o app pergunta antes de enviar ou apagar qualquer coisa.
      </span>
    </>
  )
}
