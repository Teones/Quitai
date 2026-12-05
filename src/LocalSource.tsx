import type { Account } from './account/useAccount.ts'
import type { Repository } from './data/repository.ts'
import { statusLabel } from './data/status.ts'
import { useAppData } from './data/useAppData.ts'
import { Screens } from './Screens.tsx'
import { Waiting } from './ui/Waiting.tsx'

interface Props {
  repository: Repository
  example: boolean
  account: Account
}

/** Sem conta: tudo no aparelho. */
export function LocalSource({ repository, example, account }: Props) {
  const { data, update, status, loadFailed } = useAppData(repository)

  if (loadFailed) {
    return (
      <p role="alert" className="mensagem">
        Não foi possível ler os dados deste aparelho. Nada foi apagado. Feche e abra o app de novo.
      </p>
    )
  }
  if (!data) return <Waiting text="Carregando…" />
  return <Screens data={data} update={update} status={statusLabel(status, example)} account={account} onLeave={async () => true} />
}
