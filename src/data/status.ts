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

export function statusLabel(status: SaveStatus, example: boolean): Status {
  if (example) return { text: '● Dados de exemplo: nada é salvo', color: 'var(--alerta)' }
  return STATUS[status]
}
