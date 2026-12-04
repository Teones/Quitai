import styles from './ui.module.css'

export const ACCENT = '#8FA2FF'

/** Opção colorida, marcada ou não. */
export function Chip({ name, color = ACCENT, on, onClick }: { name: string; color?: string; on: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      className={styles.chip}
      aria-pressed={on}
      onClick={onClick}
      style={{ borderColor: color, background: on ? color : 'transparent', color: on ? 'var(--fundo)' : undefined }}
    >
      {name}
    </button>
  )
}
