import '@fontsource-variable/manrope'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import { localRepository, memoryRepository, type Repository } from './data/repository.ts'
import { toIsoDate } from './domain/dates.ts'
import './index.css'

async function start() {
  let repository: Repository = localRepository()
  let example = false
  // Só em desenvolvimento: ?exemplo mostra dados fictícios sem tocar nos guardados.
  if (import.meta.env.DEV && new URLSearchParams(location.search).has('exemplo')) {
    const { exampleData } = await import('./data/example.ts')
    repository = memoryRepository(exampleData(toIsoDate(new Date())))
    example = true
  }
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App repository={repository} example={example} />
    </StrictMode>,
  )
}

void start()
