import { startView } from './account/startView.ts'
import { useAccount, type LoadAuth } from './account/useAccount.ts'
import { CloudSource } from './CloudSource.tsx'
import type { OpenCloud } from './cloud/cloudStore.ts'
import { isLeaving } from './cloud/leave.ts'
import type { Repository } from './data/repository.ts'
import { LocalSource } from './LocalSource.tsx'
import { Welcome } from './screens/Welcome.tsx'
import { Waiting } from './ui/Waiting.tsx'

interface Props {
  repository: Repository
  openCloud: OpenCloud
  example?: boolean
  loadAuth?: LoadAuth
}

/** Escolhe de onde vêm os dados: da conta ou do aparelho. */
export function App({ repository, openCloud, example = false, loadAuth = null }: Props) {
  const account = useAccount(loadAuth)
  if (isLeaving()) return <Waiting text="Saindo…" />

  const view = startView(account)
  if (view === 'loading') return <Waiting text="Carregando…" />
  if (view === 'welcome') return <Welcome account={account} />
  if (account.user) return <CloudSource key={account.user.id} userId={account.user.id} open={openCloud} repository={repository} account={account} />
  return <LocalSource repository={repository} example={example} account={account} />
}
