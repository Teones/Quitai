import styles from './DiscardWarning.module.css'
import ui from './ui.module.css'

export function DiscardWarning({ onKeep, onDiscard }: { onKeep: () => void; onDiscard: () => void }) {
  return (
    <div className={styles.descartar} role="alertdialog" aria-label="Descartar alterações">
      <span>Descartar o que foi alterado?</span>
      <div>
        <button type="button" className={ui.botao} onClick={onKeep}>
          Continuar editando
        </button>
        <button type="button" className={styles.perigo} onClick={onDiscard}>
          Descartar
        </button>
      </div>
    </div>
  )
}
