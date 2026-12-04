import type { Account } from '../account/useAccount.ts'
import type { Status } from '../data/status.ts'
import ui from '../ui/ui.module.css'
import { DeleteAccount } from './DeleteAccount.tsx'
import { LeaveAccount } from './LeaveAccount.tsx'
import { LoginButton } from './LoginButton.tsx'
import styles from './Login.module.css'

interface Props {
  account: Account
  status: Status
  onLeave: (discardUnsent: boolean) => Promise<boolean>
  onDelete?: () => Promise<void>
  onBackup: () => void
}

export function AccountSection({ account, status, onLeave, onDelete, onBackup }: Props) {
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
        <span className={ui.rotulo}>
          {user ? 'Seus dados ficam na nuvem, com uma cópia neste aparelho.' : 'Se limpar o navegador ou perder o aparelho, os dados se perdem.'}
        </span>
        {!user && account.available && <LoginButton account={account} />}
        {user && <LeaveAccount onLeave={onLeave} onBackup={onBackup} />}
        {user && onDelete && <DeleteAccount onDelete={onDelete} onBackup={onBackup} />}
      </div>
    </>
  )
}
