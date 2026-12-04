import { useState } from 'react'
import type { Account } from '../account/useAccount.ts'
import type { Status } from '../data/status.ts'
import ui from '../ui/ui.module.css'
import { LoginButton } from './LoginButton.tsx'
import styles from './Login.module.css'

interface Props {
  account: Account
  status: Status
  onLeave: () => Promise<string>
}

export function AccountSection({ account, status, onLeave }: Props) {
  const [leaving, setLeaving] = useState(false)
  const [busy, setBusy] = useState(false)
  const [blocked, setBlocked] = useState('')
  const { user } = account

  async function leave() {
    setBusy(true)
    setBlocked('')
    setBlocked(await onLeave())
    setBusy(false)
  }

  return (
    <>
      <span className={ui.rotulo}>Conta</span>
      <div className={styles.conta}>
        <strong>{user ? user.name || user.email : 'Sem conta'}</strong>
        {user && <span className={ui.rotulo}>{user.email}</span>}
        <span role="status" style={{ color: status.color }}>
          {status.text}
        </span>
        <span className={ui.rotulo}>
          {user ? 'Seus dados ficam na nuvem, com uma cópia neste aparelho.' : 'Se limpar o navegador ou perder o aparelho, os dados se perdem.'}
        </span>

        {!user && account.available && <LoginButton account={account} />}

        {user && !leaving && (
          <button type="button" className={ui.botao} onClick={() => setLeaving(true)}>
            Sair da conta
          </button>
        )}
        {user && leaving && (
          <>
            <span>Sair da conta? A cópia dela neste aparelho será apagada. O que está na nuvem continua lá.</span>
            {blocked && (
              <span role="alert" className={styles.erro}>
                {blocked}
              </span>
            )}
            <div className={styles.sair}>
              <button type="button" className={ui.botao} disabled={busy} onClick={() => setLeaving(false)}>
                Ficar
              </button>
              <button type="button" className={styles.confirmarSaida} disabled={busy} onClick={leave}>
                {busy ? 'Saindo…' : 'Sair'}
              </button>
            </div>
          </>
        )}
      </div>
    </>
  )
}
