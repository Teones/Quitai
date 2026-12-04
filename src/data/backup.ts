import type { IsoDate } from '../domain/dates.ts'
import { DATA_VERSION, type AppData } from './appData.ts'
import { isAppData } from './backupCheck.ts'

const APP = 'quitai'

export interface Backup {
  /** Dia em que o arquivo foi gerado. */
  date: IsoDate
  data: AppData
}

export type BackupResult = { ok: true; value: Backup } | { ok: false; message: string }

export function backupFileName(today: IsoDate) {
  return `quitai-backup-${today}.json`
}

export function backupText(data: AppData, today: IsoDate) {
  return JSON.stringify({ app: APP, date: today, data }, null, 2)
}

function refused(message: string): BackupResult {
  return { ok: false, message }
}

export function readBackup(text: string): BackupResult {
  let file
  try {
    file = JSON.parse(text)
  } catch {
    return refused('Este arquivo não é um backup do Quitaí.')
  }
  if (file?.app !== APP) return refused('Este arquivo não é um backup do Quitaí.')
  if (file.data?.version > DATA_VERSION) return refused('Este backup foi feito por uma versão mais nova do app.')
  if (typeof file.date !== 'string' || !isAppData(file.data)) return refused('O backup está incompleto ou foi alterado.')
  return { ok: true, value: { date: file.date, data: file.data } }
}

function amount(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`
}

export function summary(data: AppData) {
  const people = amount(data.people.length, 'pessoa', 'pessoas')
  const banks = amount(data.banks.length, 'banco', 'bancos')
  const purchases = amount(data.purchases.length, 'compra', 'compras')
  return `${people}, ${banks} e ${purchases}`
}
