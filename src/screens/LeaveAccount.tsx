import { useState } from 'react'
import ui from '../ui/ui.module.css'
import styles from './Login.module.css'

interface Props {
  /** Sai da conta. Sem `discardUnsent`, devolve false se há algo por enviar. */
  onLeave: (discardUnsent: boolean) => Promise<boolean>
  onBackup: () => void
}

export function LeaveAccount({ onLeave, onBackup }: Props) {
  const [step, setStep] = useState<'closed' | 'ask' | 'unsent'>('closed')
  const [busy, setBusy] = useState(false)

  async function leave(discardUnsent: boolean) {
    setBusy(true)
    if (!(await onLeave(discardUnsent))) setStep('unsent')
    setBusy(false)
  }

  if (step === 'closed') {
    return (
      <button type="button" className={ui.botao} onClick={() => setStep('ask')}>
        Sair da conta
      </button>
    )
  }

  if (step === 'unsent') {
    return (
      <div className={styles.pergunta} role="alertdialog" aria-label="Alterações não enviadas">
        <strong className={styles.atencao}>
          Há alterações que ainda não chegaram à nuvem. Se sair agora, elas serão apagadas deste aparelho e perdidas.
        </strong>
        <button type="button" className={ui.botao} onClick={onBackup}>
          Baixar backup
        </button>
        <button type="button" className={ui.botao} disabled={busy} onClick={() => setStep('closed')}>
          Continuar na conta
        </button>
        <button type="button" className={styles.apagar} disabled={busy} onClick={() => leave(true)}>
          {busy ? 'Saindo…' : 'Sair e perder o que não foi enviado'}
        </button>
      </div>
    )
  }

  return (
    <div className={styles.pergunta}>
      <span>Sair da conta? A cópia dela neste aparelho será apagada e o app volta ao modo sem conta, vazio. O que está na nuvem continua lá.</span>
      <div className={styles.sair}>
        <button type="button" className={ui.botao} disabled={busy} onClick={() => setStep('closed')}>
          Ficar
        </button>
        <button type="button" className={styles.apagar} disabled={busy} onClick={() => leave(false)}>
          {busy ? 'Saindo…' : 'Sair'}
        </button>
      </div>
    </div>
  )
}
