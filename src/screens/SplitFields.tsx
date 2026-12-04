import type { Person } from '../domain/settings.ts'
import { formatCents } from '../domain/money.ts'
import { Chip } from '../ui/Chip.tsx'
import ui from '../ui/ui.module.css'
import { sharesOf, splitMessage, type PurchaseForm } from './purchaseForm.ts'
import styles from './PurchaseEditor.module.css'

interface Props {
  form: PurchaseForm
  people: Person[]
  onChange: (change: Partial<PurchaseForm>) => void
}

/** Divisão entre duas ou mais pessoas. */
export function SplitFields({ form, people, onChange }: Props) {
  const message = splitMessage(form)

  return (
    <>
      <div className={styles.duas}>
        <Chip name="Igual" on={form.mode === 'equal'} onClick={() => onChange({ mode: 'equal' })} />
        <Chip name="Por valor" on={form.mode === 'custom'} onClick={() => onChange({ mode: 'custom' })} />
      </div>
      {sharesOf(form).map((share) => {
        const name = people.find((p) => p.id === share.personId)?.name ?? '?'
        return (
          <label key={share.personId} className={styles.parte}>
            <strong>{name}</strong>
            {form.mode === 'equal' && <span>{formatCents(share.cents)}</span>}
            {form.mode === 'custom' && (
              <input
                className={ui.campo}
                inputMode="decimal"
                placeholder="0,00"
                value={form.values[share.personId] ?? ''}
                onChange={(e) => onChange({ values: { ...form.values, [share.personId]: e.target.value } })}
              />
            )}
          </label>
        )
      })}
      {form.mode === 'custom' && (
        <span className={styles.soma} style={{ color: message.ok ? 'var(--ok)' : 'var(--erro)' }}>
          {message.text}
        </span>
      )}
    </>
  )
}
