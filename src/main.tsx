import '@fontsource-variable/manrope'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import type { AuthService } from './account/authService.ts'
import { firebaseConfig } from './account/config.ts'
import type { LoadAuth } from './account/useAccount.ts'
import { App } from './App.tsx'
import type { OpenCloud } from './cloud/cloudStore.ts'
import { hasPendingErase } from './cloud/copyMarks.ts'
import { localRepository, memoryRepository, type Repository } from './data/repository.ts'
import { toIsoDate } from './domain/dates.ts'
import './index.css'

let authService: Promise<AuthService> | undefined

/** O Firebase é carregado à parte, para o app abrir antes. */
function loadFirebaseAuth() {
  authService ??= import('./account/firebaseAuth.ts').then((module) => module.createAuthService())
  return authService
}

const loadFirestore = () => import('./cloud/firestoreStore.ts')

const openCloud: OpenCloud = (userId) => loadFirestore().then((module) => module.openStore(userId))

async function start() {
  let repository: Repository = localRepository()
  let example = false
  // Só em desenvolvimento: ?exemplo mostra dados fictícios sem tocar nos guardados.
  if (import.meta.env.DEV && new URLSearchParams(location.search).has('exemplo')) {
    const { exampleData } = await import('./data/example.ts')
    repository = memoryRepository(exampleData(toIsoDate(new Date())))
    example = true
  }
  let loadAuth: LoadAuth = null
  if (!example && firebaseConfig()) loadAuth = loadFirebaseAuth
  if (loadAuth && hasPendingErase()) {
    // Ficou uma cópia de conta de uma saída que não terminou.
    try {
      await (await loadFirestore()).eraseLeftover()
    } catch {
      // Tenta de novo na próxima abertura.
    }
  }
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App repository={repository} example={example} loadAuth={loadAuth} openCloud={openCloud} />
    </StrictMode>,
  )
}

void start()
