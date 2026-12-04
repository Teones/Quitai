import { useState } from 'react'
import type { AppData } from '../data/appData.ts'
import type { Month } from '../domain/dates.ts'
import { MAX_ITEM_NAME } from '../domain/settings.ts'
import { SubHeader } from '../ui/SubHeader.tsx'
import ui from '../ui/ui.module.css'
import { ColorPicker } from './ColorPicker.tsx'
import { DayField } from './DayField.tsx'
import { clearCorrection, correct, monthDates, removeItem, saveForm, type ItemForm, type SaveResult } from './itemForm.ts'
import { MonthCorrection } from './MonthCorrection.tsx'
import styles from './Settings.module.css'

interface Props {
  data: AppData
  initial: ItemForm
  /** Fatura atual, ponto de partida das correções. */
  invoice: Month
  /** Recebe os dados alterados, ou nada se a pessoa desistiu. */
  onDone: (data?: AppData) => void
}

export function ItemEditor({ data, initial, invoice, onDone }: Props) {
  const [form, setForm] = useState(initial)
  const [message, setMessage] = useState('')
  const [discard, setDiscard] = useState(false)
  const [month, setMonth] = useState(invoice)

  function change(next: Partial<ItemForm>) {
    setForm((f) => ({ ...f, ...next }))
    setMessage('')
  }

  function finish(result: SaveResult) {
    if (result.ok) onDone(result.data)
    else setMessage(result.message)
  }

  function back() {
    const changed = JSON.stringify(form) !== JSON.stringify(initial)
    if (changed) setDiscard(true)
    else onDone()
  }

  const noun = form.kind === 'person' ? 'pessoa' : 'banco'
  const action = form.isNew ? 'Adicionar' : 'Editar'
  const dates = monthDates(form, month)

  function changeDate(field: 'closing' | 'due', date: string) {
    setForm((f) => correct(f, month, field, date))
    setMessage('')
  }

  return (
    <>
      <SubHeader title={`${action} ${noun}`} back="Cancelar" onBack={back} />
      <main className={ui.corpo}>
        {discard && (
          <div className={styles.descartar} role="alertdialog" aria-label="Descartar alterações">
            <span>Descartar o que foi alterado?</span>
            <div>
              <button type="button" className={ui.botao} onClick={() => setDiscard(false)}>
                Continuar editando
              </button>
              <button type="button" className={styles.perigo} onClick={() => onDone()}>
                Descartar
              </button>
            </div>
          </div>
        )}

        <input
          className={ui.campo}
          aria-label="Nome"
          placeholder="Nome"
          maxLength={MAX_ITEM_NAME}
          value={form.name}
          onChange={(e) => change({ name: e.target.value })}
        />

        {form.kind === 'bank' && (
          <>
            <div className={styles.dias}>
              <DayField label="Dia que a fatura fecha" value={form.closingDay} onChange={(closingDay) => change({ closingDay })} />
              <DayField label="Dia do vencimento" value={form.dueDay} onChange={(dueDay) => change({ dueDay })} />
            </div>
            <label className={styles.marcar}>
              <input type="checkbox" checked={form.shiftClosing} onChange={(e) => change({ shiftClosing: e.target.checked })} />
              <span>Fechamento em fim de semana passa para o próximo dia útil</span>
            </label>
            <span className={ui.rotulo}>
              O vencimento em fim de semana sempre vai para segunda. Mudar os dias não move compras já lançadas.
            </span>

            {dates && (
              <MonthCorrection
                month={month}
                dates={dates}
                corrected={Object.keys(form.overrides).sort()}
                onMonth={setMonth}
                onDate={changeDate}
                onClear={() => setForm((f) => clearCorrection(f, month))}
              />
            )}
          </>
        )}

        <ColorPicker color={form.color} others={[...data.people, ...data.banks].filter((x) => x.id !== form.id)} onChange={(color) => change({ color })} />
      </main>

      <footer className={styles.rodape}>
        {message && (
          <span role="alert" className={styles.erro}>
            {message}
          </span>
        )}
        <button type="button" className={ui.primario} onClick={() => finish(saveForm(data, form))}>
          Salvar
        </button>
        {!form.isNew && (
          <button type="button" className={styles.remover} onClick={() => finish(removeItem(data, form))}>
            Remover
          </button>
        )}
      </footer>
    </>
  )
}
