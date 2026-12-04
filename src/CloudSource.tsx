import type { Account } from './account/useAccount.ts'
import type { OpenCloud } from './cloud/cloudStore.ts'
import { abandonAccount, leaveAccount } from './cloud/leave.ts'
import { useCloudData } from './cloud/useCloudData.ts'
import { cloudLabel } from './data/status.ts'
import { CloudProblem } from './screens/CloudProblem.tsx'
import { Screens } from './Screens.tsx'

interface Props {
  userId: string
  open: OpenCloud
  account: Account
}

/** Com conta: os dados vêm da nuvem. */
export function CloudSource({ userId, open, account }: Props) {
  const { data, update, status, store, loadFailed, needsNetwork } = useCloudData(open, userId)

  if (loadFailed) {
    return (
      <CloudProblem
        text="Não foi possível abrir os dados da sua conta. Nada foi apagado na nuvem."
        onLeave={() => abandonAccount(account.signOut)}
      />
    )
  }
  if (data && store) {
    return <Screens data={data} update={update} status={cloudLabel(status)} account={account} onLeave={() => leaveAccount(store, account.signOut)} />
  }
  if (needsNetwork) {
    return (
      <CloudProblem
        text="Esperando a internet: a primeira abertura da conta neste aparelho precisa de conexão."
        onLeave={() => abandonAccount(account.signOut)}
      />
    )
  }
  return <p className="mensagem">Abrindo sua conta…</p>
}
