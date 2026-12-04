import { useState } from 'react'
import type { Account } from '../account/useAccount.ts'
import { LoginButton } from './LoginButton.tsx'
import styles from './Login.module.css'
import { PrivacyScreen } from './PrivacyScreen.tsx'

export function Welcome({ account }: { account: Account }) {
  const [privacy, setPrivacy] = useState(false)
  if (privacy) return <PrivacyScreen onBack={() => setPrivacy(false)} />

  return (
    <main className={`${styles.entrada} rolagem`}>
      <img src="/icone.svg" alt="" width="72" height="72" />
      <h1>
        quita<span>í</span>
      </h1>
      <p>Seus cartões organizados, no celular e no PC.</p>
      <LoginButton account={account} />
      <span className={styles.aviso}>O app não pede senha nem acesso ao seu banco.</span>
      <button type="button" className={styles.semConta} onClick={account.chooseLocal}>
        Usar sem conta
      </button>
      <span className={styles.aviso}>Sem conta, os dados ficam só neste aparelho. Se limpar o navegador ou trocar de aparelho, eles se perdem.</span>
      <button type="button" className={styles.privacidade} onClick={() => setPrivacy(true)}>
        Privacidade
      </button>
    </main>
  )
}
