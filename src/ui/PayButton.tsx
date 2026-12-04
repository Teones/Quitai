import styles from './PayButton.module.css'

interface Props {
  /** true para uma conta já paga: o botão passa a cancelar o pagamento. */
  paid: boolean
  label?: string
  onClick: () => void
}

export function PayButton({ paid, label, onClick }: Props) {
  const text = paid ? 'Cancelar pagamento' : 'Marcar pago'
  return (
    <button type="button" className={paid ? styles.cancelar : styles.pagar} onClick={onClick}>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        {paid && (
          <>
            <circle cx="12" cy="12" r="9" />
            <path d="M6 6l12 12" />
          </>
        )}
        {!paid && <path d="M5 13l4 4L19 7" />}
      </svg>
      {label ?? text}
    </button>
  )
}
