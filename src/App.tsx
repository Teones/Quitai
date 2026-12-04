import { useState } from 'react'
import type { Repository } from './data/repository.ts'
import { useAppData } from './data/useAppData.ts'
import { useToday } from './data/useToday.ts'
import { ComingSoon } from './screens/ComingSoon.tsx'
import { Home, type SubScreen } from './screens/Home.tsx'
import { noFilters, type HomeFilters } from './screens/homeView.ts'

const TITLES: Record<SubScreen, string> = { settings: 'Ajustes', new: 'Novo gasto', simulate: 'Quanto pagar?' }

export function App({ repository, example = false }: { repository: Repository; example?: boolean }) {
  const { data, status, loadFailed } = useAppData(repository)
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
  if (screen) return <ComingSoon title={TITLES[screen]} onBack={() => setScreen(null)} />

  return (
    <Home
      data={data}
      status={status}
      today={today}
      example={example}
      filters={filters}
      onFilters={(change) => setFilters((f) => ({ ...f, ...change }))}
      onOpen={setScreen}
    />
  )
}
