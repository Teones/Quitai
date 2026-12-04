import { useState } from 'react'
import type { Account } from '../account/useAccount.ts'
import type { AppData } from '../data/appData.ts'
import type { Status } from '../data/status.ts'
import { currentInvoice, type Bank } from '../domain/cycle.ts'
import type { IsoDate } from '../domain/dates.ts'
import { parseCents, type Cents } from '../domain/money.ts'
import { SubHeader } from '../ui/SubHeader.tsx'
import ui from '../ui/ui.module.css'
import { AccountSection } from './AccountSection.tsx'
import { DataSection } from './DataSection.tsx'
import { ItemEditor } from './ItemEditor.tsx'
import { ItemRow } from './ItemRow.tsx'
import { openForm, type ItemForm, type Kind } from './itemForm.ts'
import loginStyles from './Login.module.css'
import { PrivacyScreen } from './PrivacyScreen.tsx'
import { saveBackup } from './saveBackup.ts'
import styles from './Settings.module.css'

interface Props {
  data: AppData
  status: Status
  account: Account
  onLeave: (discardUnsent: boolean) => Promise<boolean>
  onDelete?: () => Promise<void>
  today: IsoDate
  /** Abre direto o cadastro de um banco novo. */
  startWithBank: boolean
  onChange: (data: AppData) => void
  onRestore: (data: AppData) => void
  onBack: () => void
}

function toText(cents: Cents) {
  return (cents / 100).toFixed(2).replace('.', ',').replace(/,00$/, '')
}

/** Vazio vale zero; null é um valor inválido. */
function parseTolerance(text: string) {
  if (text.trim() === '') return 0
  return parseCents(text)
}

function bankInfo(bank: Bank) {
  if (!bank.cycle) return 'Sem dias cadastrados'
  return `Fecha dia ${bank.cycle.closingDay} · vence dia ${bank.cycle.dueDay}`
}

export function Settings({ data, status, account, onLeave, onDelete, today, startWithBank, onChange, onRestore, onBack }: Props) {
  const [form, setForm] = useState<ItemForm | null>(() => (startWithBank ? openForm(data, 'bank') : null))
  const [tolerance, setTolerance] = useState(() => toText(data.tolerance))

  const [privacy, setPrivacy] = useState(false)

  function changeTolerance(text: string) {
    setTolerance(text)
    const cents = parseTolerance(text)
    if (cents !== null) onChange({ ...data, tolerance: cents })
  }

  function restore(next: AppData) {
    setTolerance(toText(next.tolerance))
    onRestore(next)
  }

  if (privacy) return <PrivacyScreen onBack={() => setPrivacy(false)} />

  if (form) {
    return (
      <ItemEditor
        data={data}
        initial={form}
        invoice={currentInvoice(data.banks, today)}
        onDone={(next) => {
          if (next) onChange(next)
          setForm(null)
        }}
      />
    )
  }

  function edit(kind: Kind, id?: string) {
    setForm(openForm(data, kind, id))
  }

  return (
    <>
      <SubHeader title="Ajustes" onBack={onBack} />
      <main className={`${ui.corpo} rolagem`}>
        <span className={ui.rotulo}>Pessoas</span>
        {data.people.map((p) => (
          <ItemRow key={p.id} name={p.name} color={p.color} info="Pessoa" onClick={() => edit('person', p.id)} />
        ))}
        <button type="button" className={styles.novo} onClick={() => edit('person')}>
          + Pessoa
        </button>

        <span className={ui.rotulo}>Bancos</span>
        {data.banks.map((b) => (
          <ItemRow key={b.id} name={b.name} color={b.color} info={bankInfo(b)} onClick={() => edit('bank', b.id)} />
        ))}
        <button type="button" className={styles.novo} onClick={() => edit('bank')}>
          + Banco
        </button>

        <label className={styles.tolerancia}>
          <span>Sugestão pode passar até R$</span>
          <input
            className={ui.campo}
            inputMode="decimal"
            placeholder="0"
            aria-label="Tolerância"
            value={tolerance}
            onChange={(e) => changeTolerance(e.target.value)}
          />
        </label>
        {parseTolerance(tolerance) === null && <span className={styles.erro}>Valor inválido.</span>}

        <DataSection data={data} cloud={account.user !== null} today={today} onRestore={restore} />

        <AccountSection account={account} status={status} onLeave={onLeave} onDelete={onDelete} onBackup={() => saveBackup(data, today)} />
        <button type="button" className={loginStyles.privacidade} onClick={() => setPrivacy(true)}>
          Privacidade
        </button>
      </main>
    </>
  )
}
