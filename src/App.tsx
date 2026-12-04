import { useState } from 'react'
import type { AppData } from './data/appData.ts'
import type { Repository } from './data/repository.ts'
import { statusLabel } from './data/status.ts'
import { useAppData } from './data/useAppData.ts'
import { useToday } from './data/useToday.ts'
import { ComingSoon } from './screens/ComingSoon.tsx'
import { Home, type SubScreen } from './screens/Home.tsx'
import { noFilters, type HomeFilters } from './screens/homeView.ts'
import { Settings } from './screens/Settings.tsx'

const TITLES = { new: 'Novo gasto', simulate: 'Quanto pagar?' }

export function App({ repository, example = false }: { repository: Repository; example?: boolean }) {
  const { data, update, status, loadFailed } = useAppData(repository)
  const today = useToday()
  const [screen, setScreen] = useState<SubScreen | null>(null)
  const [filters, setFilters] = useState<HomeFilters>(noFilters)

  if (loadFailed) {
    return (
      <p role="alert" className="mensagem">
        Não foi possível ler os dados deste aparelho. Nada foi apagado. Feche e abra o app de novo.
      </p>
    )
  }
  if (!data) return <p className="mensagem">Carregando…</p>
  const label = statusLabel(status, example)
  const back = () => setScreen(null)

  function changeSettings(next: AppData) {
    update(() => next)
    // Um filtro não pode apontar para quem foi removido.
    setFilters((f) => {
      const personExists = next.people.some((p) => p.id === f.personId)
      const bankExists = next.banks.some((b) => b.id === f.bankId)
      return { ...f, personId: personExists ? f.personId : '', bankId: bankExists ? f.bankId : '' }
    })
  }

  if (screen === 'settings' || screen === 'newBank') {
    return (
      <Settings
        data={data}
        status={label}
        today={today}
        startWithBank={screen === 'newBank'}
        onChange={changeSettings}
        onBack={back}
      />
    )
  }
  if (screen) return <ComingSoon title={TITLES[screen]} onBack={back} />

  return (
    <Home
      data={data}
      status={label}
      today={today}
      filters={filters}
      onFilters={(change) => setFilters((f) => ({ ...f, ...change }))}
      onOpen={setScreen}
    />
  )
}
