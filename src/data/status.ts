import type { CloudStatus } from '../cloud/cloudStatus.ts'
import type { SaveStatus } from './useAppData.ts'

export interface Status {
  text: string
  color: string
}

const STATUS: Record<SaveStatus, Status> = {
  saved: { text: '● Salvo só neste aparelho', color: 'var(--alerta)' },
  saving: { text: '● Salvando…', color: 'var(--suave)' },
  error: { text: '● Não foi possível salvar neste aparelho', color: 'var(--erro)' },
}

const CLOUD: Record<CloudStatus, Status> = {
  saved: { text: '● Salvo na nuvem', color: 'var(--ok)' },
  saving: { text: '● Salvando…', color: 'var(--suave)' },
  offline: { text: '● Sem internet · guardado no aparelho', color: 'var(--alerta)' },
  error: { text: '● Não foi possível salvar na nuvem', color: 'var(--erro)' },
}

export const cloudLabel = (status: CloudStatus) => CLOUD[status]

export function statusLabel(status: SaveStatus, example: boolean): Status {
  if (example) return { text: '● Dados de exemplo: nada é salvo', color: 'var(--alerta)' }
  return STATUS[status]
}
