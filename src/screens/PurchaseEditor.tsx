import { useState } from 'react'
import type { AppData } from '../data/appData.ts'
import { monthLabel, type IsoDate, type Month } from '../domain/dates.ts'
import { isRecurring, MAX_NAME } from '../domain/purchase.ts'
import { Chip } from '../ui/Chip.tsx'
import { DiscardWarning } from '../ui/DiscardWarning.tsx'
import { SubHeader } from '../ui/SubHeader.tsx'
import ui from '../ui/ui.module.css'
import styles from './PurchaseEditor.module.css'
import {
  changeDateOrBank,
  editForm,
  missingFields,
  newForm,
  saveEditedPurchase,
  saveNewPurchase,
  targetInvoice,
  toggleNextInvoice,
  togglePerson,
  type PurchaseForm,
} from './purchaseForm.ts'
import { SplitFields } from './SplitFields.tsx'

export interface Editing {
  purchaseId: string
  key: string
}

interface Props {
  data: AppData
  today: IsoDate
  /** Sem isto, é um gasto novo. */
  editing: Editing | null
  onSave: (data: AppData, invoice: Month) => void
  onCancel: () => void
}

const KINDS = [
  { kind: 'single', name: 'Único' },
  { kind: 'installment', name: 'Parcelado' },
  { kind: 'fixed', name: 'Fixo' },
] as const

export function PurchaseEditor({ data, today, editing, onSave, onCancel }: Props) {
  const purchase = data.purchases.find((p) => p.id === editing?.purchaseId)
  const [initial] = useState(() => {
    if (editing && purchase) return editForm(purchase, editing.key) ?? newForm(today)
    return newForm(today)
  })
  const [form, setForm] = useState(initial)
  const [message, setMessage] = useState('')
  const [discard, setDiscard] = useState(false)

  const missing = missingFields(form, editing !== null)
  const invoice = targetInvoice(form)
  const recurring = editing !== null && purchase !== undefined && isRecurring(purchase, editing.key)

  function update(next: PurchaseForm) {
    setForm(next)
    setMessage('')
  }

  function change(next: Partial<PurchaseForm>) {
    update({ ...form, ...next })
  }

  function back() {
    const changed = JSON.stringify(form) !== JSON.stringify(initial)
    if (changed) setDiscard(true)
    else onCancel()
  }

  function save() {
    if (missing.length > 0) return
    let result
    if (editing) result = saveEditedPurchase(data, editing.purchaseId, editing.key, form)
    else result = saveNewPurchase(data, form)
    if (result.ok) onSave(result.data, result.invoice)
    else setMessage(result.message)
  }

  return (
    <>
      <SubHeader title={editing ? 'Editar compra' : 'Novo gasto'} back="Cancelar" onBack={back} />
      <main className={`${ui.corpo} rolagem`}>
        {discard && <DiscardWarning onKeep={() => setDiscard(false)} onDiscard={onCancel} />}
        {recurring && <span className={styles.atencao}>As alterações valem desta fatura em diante.</span>}

        <input
          className={styles.valor}
          inputMode="decimal"
          placeholder="R$ 0,00"
          aria-label="Valor da compra ou da parcela"
          value={form.value}
          onChange={(e) => change({ value: e.target.value })}
        />
        <input
          className={ui.campo}
          placeholder="Nome da compra"
          aria-label="Nome da compra"
          maxLength={MAX_NAME}
          value={form.name}
          onChange={(e) => change({ name: e.target.value })}
        />
        <label className={styles.data}>
          <span className={ui.rotulo}>Data da compra</span>
          <input
            type="date"
            className={ui.campo}
            value={form.date}
            onChange={(e) => update(changeDateOrBank(data.banks, form, { date: e.target.value }))}
          />
        </label>
        <label className={styles.proxima}>
          <input type="checkbox" checked={form.offset >= 1} onChange={() => update(toggleNextInvoice(form))} />
          <span>
            <strong>Próxima fatura</strong>
            {invoice && <span className={ui.rotulo}>Entra na fatura de {monthLabel(invoice)}</span>}
          </span>
        </label>

        <span className={ui.rotulo}>De quem (pode marcar mais de um)</span>
        <div className={styles.quatro}>
          {data.people.map((p) => (
            <Chip key={p.id} name={p.name} color={p.color} on={form.people.includes(p.id)} onClick={() => update(togglePerson(form, p.id))} />
          ))}
        </div>
        {form.people.length > 1 && <SplitFields form={form} people={data.people} onChange={change} />}

        <span className={ui.rotulo}>Banco</span>
        {data.banks.length === 0 && <span className={styles.atencao}>Cadastre um banco nos Ajustes.</span>}
        <div className={styles.duas}>
          {data.banks.map((b) => (
            <Chip key={b.id} name={b.name} color={b.color} on={form.bankId === b.id} onClick={() => update(changeDateOrBank(data.banks, form, { bankId: b.id }))} />
          ))}
        </div>

        {!editing && (
          <>
            <span className={ui.rotulo}>Tipo</span>
            <div className={styles.tres}>
              {KINDS.map((k) => (
                <Chip key={k.kind} name={k.name} on={form.kind === k.kind} onClick={() => change({ kind: k.kind })} />
              ))}
            </div>
            {form.kind === 'installment' && (
              <input
                className={ui.campo}
                inputMode="numeric"
                placeholder="Quantas parcelas? (valor é de cada uma)"
                aria-label="Número de parcelas"
                value={form.count}
                onChange={(e) => change({ count: e.target.value })}
              />
            )}
          </>
        )}
      </main>

      <footer className={styles.rodape}>
        {message && (
          <span role="alert" className={styles.erro}>
            {message}
          </span>
        )}
        <span className={ui.rotulo}>{missing.length > 0 ? `Falta: ${missing.join(', ')}` : 'Tudo certo.'}</span>
        <button type="button" className={ui.primario} disabled={missing.length > 0} onClick={save}>
          Salvar
        </button>
      </footer>
    </>
  )
}
