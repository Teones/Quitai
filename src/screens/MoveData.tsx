import { useEffect, useState } from 'react'
import type { CloudStore } from '../cloud/cloudStore.ts'
import { moveCase } from '../cloud/move.ts'
import type { AppData } from '../data/appData.ts'
import { summary } from '../data/backup.ts'
import { useToday } from '../data/useToday.ts'
import { Logo } from '../ui/Logo.tsx'
import ui from '../ui/ui.module.css'
import styles from './Login.module.css'
import { MoveConfirm } from './MoveConfirm.tsx'
import { saveBackup } from './saveBackup.ts'

interface Props {
  device: AppData
  account: AppData
  /** true depois que o servidor respondeu: só então se sabe o que há na conta. */
  synced: boolean
  store: CloudStore
  /** Grava os dados do aparelho na conta; termina quando o servidor confirma. */
  onSend: () => Promise<void>
  onClearDevice: () => Promise<void>
  /** Sai da conta e continua sem ela; false se há algo da conta por enviar. */
  onCancel: () => Promise<boolean>
}

/** Decide o destino dos dados que estavam no aparelho antes de entrar na conta. */
export function MoveData({ device, account, synced, store, onSend, onClearDevice, onCancel }: Props) {
  const today = useToday()
  const [step, setStep] = useState<'start' | 'useAccount' | 'replace' | 'sending'>('start')
  const [error, setError] = useState('')
  const situation = moveCase(device, account)
  const arrived = situation === 'sent' && step !== 'sending'

  // O aparelho só é limpo depois que tudo chegou à nuvem.
  useEffect(() => {
    if (!arrived) return
    let active = true
    store.waitUntilSent().then(() => {
      if (active) void onClearDevice()
    })
    return () => {
      active = false
    }
  }, [arrived, store, onClearDevice])

  async function send() {
    setStep('sending')
    setError('')
    try {
      await onSend()
      await onClearDevice()
    } catch {
      setError('Não foi possível enviar. Os dados continuam neste aparelho.')
      setStep('start')
    }
  }

  async function cancel() {
    setError('')
    if (!(await onCancel())) setError('Há alterações da conta ainda não enviadas. Conecte à internet e tente de novo.')
  }

  const cancelButton = (
    <button type="button" className={styles.semConta} onClick={cancel}>
      Cancelar e continuar sem conta
    </button>
  )

  if (step === 'sending' || arrived) {
    return (
      <main className={`${styles.entrada} rolagem`}>
        <Logo size="media" />
        <p role="status">Enviando os dados deste aparelho…</p>
        <span className={styles.aviso}>Se a internet estiver fraca, pode demorar. Eles só saem do aparelho depois de chegarem à nuvem.</span>
      </main>
    )
  }

  if (step === 'useAccount') {
    return (
      <MoveConfirm
        warning={`Os dados deste aparelho (${summary(device)}) serão apagados. Fica o que está na conta. Não dá para desfazer.`}
        backupLabel="Baixar backup deste aparelho"
        confirmLabel="Apagar do aparelho e usar a conta"
        onBackup={() => saveBackup(device, today)}
        onConfirm={onClearDevice}
        onBack={() => setStep('start')}
      />
    )
  }

  if (step === 'replace') {
    return (
      <MoveConfirm
        warning={`Os dados da conta (${summary(account)}) serão apagados em todos os aparelhos e trocados pelos deste. Não dá para desfazer.`}
        backupLabel="Baixar backup da conta"
        confirmLabel="Apagar da conta e enviar os deste aparelho"
        onBackup={() => saveBackup(account, today)}
        onConfirm={send}
        onBack={() => setStep('start')}
      />
    )
  }

  if (!synced) {
    return (
      <main className={`${styles.entrada} rolagem`}>
        <Logo size="media" />
        <p role="status">Esperando a internet para ver o que há na conta.</p>
        {cancelButton}
      </main>
    )
  }

  return (
    <main className={`${styles.entrada} rolagem`}>
      <Logo size="media" />
      <h1>{situation === 'send' ? 'Enviar para a conta?' : 'Qual fica?'}</h1>
      <p>Este aparelho tem {summary(device)}.</p>
      {situation === 'choose' && <p>A conta já tem {summary(account)}. Os dois não são juntados.</p>}
      {error && (
        <span role="alert" className={styles.erro}>
          {error}
        </span>
      )}
      {situation === 'send' && (
        <>
          <button type="button" className={ui.primario} onClick={send}>
            Enviar os dados para a conta
          </button>
          <span className={styles.aviso}>O dono deste app consegue ver, pelo console do Firebase, o que for guardado na nuvem.</span>
          <button type="button" className={styles.semConta} onClick={() => saveBackup(device, today)}>
            Baixar backup deste aparelho
          </button>
        </>
      )}
      {situation === 'choose' && (
        <>
          <button type="button" className={ui.primario} onClick={() => setStep('useAccount')}>
            Usar os dados da conta
          </button>
          <button type="button" className={styles.semConta} onClick={() => setStep('replace')}>
            Substituir a conta pelos deste aparelho
          </button>
        </>
      )}
      {cancelButton}
    </main>
  )
}
