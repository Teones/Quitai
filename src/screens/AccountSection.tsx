import { useState } from 'react'
import type { Account } from '../account/useAccount.ts'
import type { Status } from '../data/status.ts'
import ui from '../ui/ui.module.css'
import { LoginButton } from './LoginButton.tsx'
import styles from './Login.module.css'

export function AccountSection({ account, status }: { account: Account; status: Status }) {
  const [leaving, setLeaving] = useState(false)
  const { user } = account

  return (
    <>
      <span className={ui.rotulo}>Conta</span>
      <div className={styles.conta}>
        <strong>{user ? user.name || user.email : 'Sem conta'}</strong>
        {user && <span className={ui.rotulo}>{user.email}</span>}
        <span role="status" style={{ color: status.color }}>
          {status.text}
        </span>
        <span className={ui.rotulo}>Se limpar o navegador ou perder o aparelho, os dados se perdem.</span>

        {!user && account.available && <LoginButton account={account} />}

        {user && !leaving && (
          <button type="button" className={ui.botao} onClick={() => setLeaving(true)}>
            Sair da conta
          </button>
        )}
        {user && leaving && (
          <>
            <span>Sair da conta? Os dados deste aparelho continuam aqui.</span>
            <div className={styles.sair}>
              <button type="button" className={ui.botao} onClick={() => setLeaving(false)}>
                Ficar
              </button>
              <button
                type="button"
                className={styles.confirmarSaida}
                onClick={() => {
                  setLeaving(false)
                  void account.signOut()
                }}
              >
                Sair
              </button>
            </div>
          </>
        )}
      </div>
    </>
  )
}
