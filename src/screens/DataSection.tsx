import { useRef, useState, type ChangeEvent } from 'react'
import type { AppData } from '../data/appData.ts'
import { backupFileName, backupText, readBackup, type Backup } from '../data/backup.ts'
import { csvFileName, csvText } from '../data/csv.ts'
import type { IsoDate } from '../domain/dates.ts'
import { downloadFile } from '../ui/download.ts'
import ui from '../ui/ui.module.css'
import { RestoreConfirm } from './RestoreConfirm.tsx'

interface Props {
  data: AppData
  cloud: boolean
  today: IsoDate
  onRestore: (data: AppData) => void
}

/** Backup, exportação e restauração. */
export function DataSection({ data, cloud, today, onRestore }: Props) {
  const input = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<Backup | null>(null)
  const [message, setMessage] = useState('')

  function saveBackup() {
    downloadFile(backupFileName(today), backupText(data, today), 'application/json')
  }

  function saveCsv() {
    downloadFile(csvFileName(today), csvText(data, today), 'text/csv;charset=utf-8')
  }

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    // Limpa para o mesmo arquivo poder ser escolhido de novo.
    event.target.value = ''
    if (!file) return
    setPending(null)
    try {
      const result = readBackup(await file.text())
      if (result.ok) setPending(result.value)
      setMessage(result.ok ? '' : result.message)
    } catch {
      setMessage('Não foi possível ler o arquivo.')
    }
  }

  function restore(backup: Backup) {
    onRestore(backup.data)
    setPending(null)
    setMessage('Backup restaurado.')
  }

  return (
    <>
      <span className={ui.rotulo}>Seus dados</span>
      <button type="button" className={ui.botao} onClick={saveBackup}>
        Baixar backup
      </button>
      <button type="button" className={ui.botao} onClick={() => input.current?.click()}>
        Restaurar backup
      </button>
      <button type="button" className={ui.botao} onClick={saveCsv}>
        Exportar CSV (planilha)
      </button>
      <span className={ui.rotulo}>Para restaurar, use o arquivo do backup. O CSV serve só para abrir na planilha.</span>
      <input ref={input} type="file" accept=".json,application/json" aria-label="Arquivo de backup" hidden onChange={choose} />
      {message && <span role="alert">{message}</span>}
      {pending && (
        <RestoreConfirm
          current={data}
          cloud={cloud}
          backup={pending}
          onSaveCurrent={saveBackup}
          onConfirm={() => restore(pending)}
          onCancel={() => setPending(null)}
        />
      )}
    </>
  )
}
