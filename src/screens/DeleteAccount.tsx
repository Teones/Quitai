import { useState } from 'react'
import { deleteMessage } from '../account/loginMessage.ts'
import ui from '../ui/ui.module.css'
import styles from './Login.module.css'

interface Props {
  /** Pede o login de novo e apaga tudo. */
  onDelete: () => Promise<void>
  onBackup: () => void
}

export function DeleteAccount({ onDelete, onBackup }: Props) {
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  async function remove() {
    if (!navigator.onLine) {
      setMessage('Sem internet. Excluir a conta precisa de conexão.')
      return
    }
    setBusy(true)
    setMessage('')
    try {
      // Nada pode esperar antes daqui, senão o navegador bloqueia a janela do Google.
      await onDelete()
    } catch (error) {
      setMessage(deleteMessage(error))
      setBusy(false)
    }
  }

  if (!asking) {
    return (
      <button type="button" className={styles.excluir} onClick={() => setAsking(true)}>
        Excluir minha conta e dados
      </button>
    )
  }

  return (
    <div className={styles.pergunta} role="alertdialog" aria-label="Excluir conta">
      <strong className={styles.atencao}>
        Isto apaga todos os dados da sua conta, na nuvem e neste aparelho, e o seu acesso ao app. Não dá para desfazer. Sua conta Google não é
        afetada.
      </strong>
      <span>Antes, saia da conta nos outros aparelhos. O Google vai pedir para você confirmar o login.</span>
      <button type="button" className={ui.botao} disabled={busy} onClick={onBackup}>
        Baixar backup
      </button>
      <button type="button" className={styles.apagar} disabled={busy} onClick={remove}>
        {busy ? 'Excluindo…' : 'Excluir conta e dados'}
      </button>
      <button type="button" className={ui.botao} disabled={busy} onClick={() => setAsking(false)}>
        Cancelar
      </button>
      {message && (
        <span role="alert" className={styles.erro}>
          {message}
        </span>
      )}
    </div>
  )
}
