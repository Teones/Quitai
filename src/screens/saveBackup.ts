import type { AppData } from '../data/appData.ts'
import { backupFileName, backupText } from '../data/backup.ts'
import type { IsoDate } from '../domain/dates.ts'
import { downloadFile } from '../ui/download.ts'

export function saveBackup(data: AppData, today: IsoDate) {
  downloadFile(backupFileName(today), backupText(data, today), 'application/json')
}
