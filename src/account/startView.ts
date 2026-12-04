import type { User } from './authService.ts'

export type LoadState = 'loading' | 'ready' | 'failed'

interface Situation {
  /** false quando não há login neste app (sem configuração ou dados de exemplo). */
  available: boolean
  /** Escolheu "Usar sem conta". */
  localOnly: boolean
  state: LoadState
  user: User | null
}

/** O que mostrar na abertura. */
export function startView({ available, localOnly, state, user }: Situation) {
  if (!available || localOnly || user) return 'app'
  if (state === 'loading') return 'loading'
  return 'welcome'
}
