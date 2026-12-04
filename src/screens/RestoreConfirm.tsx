import type { AppData } from '../data/appData.ts'
import { summary, type Backup } from '../data/backup.ts'
import ui from '../ui/ui.module.css'
import { Sheet } from '../ui/Sheet.tsx'
import styles from './Settings.module.css'

interface Props {
  current: AppData
  cloud: boolean
  backup: Backup
  onSaveCurrent: () => void
  onConfirm: () => void
  onCancel: () => void
}

export function RestoreConfirm({ current, cloud, backup, onSaveCurrent, onConfirm, onCancel }: Props) {
  const [year, month, day] = backup.date.split('-')

  return (
    <Sheet title="Restaurar backup?" onClose={onCancel}>
      <span>
        O arquivo, de {day}/{month}/{year}, tem {summary(backup.data)}.
      </span>
      <strong className={styles.atencao}>
        Tudo o que está {cloud ? 'na sua conta' : 'neste aparelho'} ({summary(current)}) será apagado e trocado pelo arquivo
        {cloud && ', em todos os aparelhos'}. Não dá para juntar nem desfazer.
      </strong>
      <button type="button" className={ui.botao} onClick={onSaveCurrent}>
        Antes, baixar backup do que está aqui
      </button>
      <button type="button" className={styles.substituir} onClick={onConfirm}>
        Substituir meus dados
      </button>
      <button type="button" className={ui.botao} onClick={onCancel}>
        Cancelar
      </button>
    </Sheet>
  )
}
