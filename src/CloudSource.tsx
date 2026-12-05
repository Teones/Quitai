import type { Account } from './account/useAccount.ts'
import type { OpenCloud } from './cloud/cloudStore.ts'
import { abandonAccount, deleteAccount, leaveAccount } from './cloud/leave.ts'
import { moveCase } from './cloud/move.ts'
import { useCloudData } from './cloud/useCloudData.ts'
import { useDeviceData } from './cloud/useDeviceData.ts'
import type { Repository } from './data/repository.ts'
import { cloudLabel } from './data/status.ts'
import { CloudProblem } from './screens/CloudProblem.tsx'
import { MoveData } from './screens/MoveData.tsx'
import { Screens } from './Screens.tsx'
import { Waiting } from './ui/Waiting.tsx'

interface Props {
  userId: string
  open: OpenCloud
  repository: Repository
  account: Account
}

/** Com conta: os dados vêm da nuvem. */
export function CloudSource({ userId, open, repository, account }: Props) {
  const { data, update, status, store, synced, loadFailed, needsNetwork } = useCloudData(open, userId)
  const device = useDeviceData(repository)

  if (loadFailed) {
    return (
      <CloudProblem
        text="Não foi possível abrir os dados da sua conta. Nada foi apagado na nuvem."
        onLeave={() => abandonAccount(account.signOut)}
      />
    )
  }
  if (needsNetwork) {
    return (
      <CloudProblem
        text="Esperando a internet: a primeira abertura da conta neste aparelho precisa de conexão."
        onLeave={() => abandonAccount(account.signOut)}
      />
    )
  }
  if (!data || !store || device.data === undefined) return <Waiting text="Abrindo sua conta…" />

  const local = device.data
  if (local && moveCase(local, data) !== 'nothing') {
    async function continueWithoutAccount() {
      await account.signOut()
      account.chooseLocal()
    }
    return (
      <MoveData
        device={local}
        account={data}
        synced={synced}
        store={store}
        onSend={() => update(() => local)}
        onClearDevice={device.clear}
        onCancel={() => leaveAccount(store, continueWithoutAccount)}
      />
    )
  }

  return (
    <Screens
      data={data}
      update={update}
      status={cloudLabel(status)}
      account={account}
      onLeave={(discardUnsent) => leaveAccount(store, account.signOut, discardUnsent)}
      onDelete={() => deleteAccount(store, account)}
    />
  )
}
