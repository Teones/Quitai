import type { AppData } from '../data/appData.ts'
import type { Entry } from '../domain/invoice.ts'
import { findOccurrence, isRecurring, type Purchase, type Scope } from '../domain/purchase.ts'
import { affectedNames } from './actions.ts'
import styles from './PurchaseSheet.module.css'

interface Props {
  data: AppData
  purchase: Purchase
  entry: Entry
  onDelete: (scope: Scope) => void
  onCancel: () => void
}

export function DeleteConfirm({ data, purchase, entry, onDelete, onCancel }: Props) {
  const recurring = isRecurring(purchase, entry.key)
  const occurrence = findOccurrence(purchase, entry.key)
  const hasPayments = occurrence?.shares.some((s) => s.payments.length > 0) ?? false

  return (
    <>
      <span>
        Excluir mesmo? Vale pra compra inteira. Afeta: <strong>{affectedNames(data, purchase, entry.key, 'this')}</strong>.
      </span>
      {hasPayments && <span className={styles.atencao}>Os pagamentos registrados nesta fatura também são apagados.</span>}
      <button type="button" className={styles.perigo} onClick={() => onDelete('this')}>
        {recurring ? 'Excluir só desta fatura' : 'Excluir'}
      </button>
      {recurring && (
        <>
          <button type="button" className={styles.perigo} onClick={() => onDelete('onward')}>
            Excluir desta fatura em diante
          </button>
          <span className={styles.info}>
            Em diante afeta: {affectedNames(data, purchase, entry.key, 'onward')}. O que já foi pago nas faturas seguintes fica.
          </span>
        </>
      )}
      <button type="button" className={styles.opcao} onClick={onCancel}>
        Cancelar
      </button>
    </>
  )
}
