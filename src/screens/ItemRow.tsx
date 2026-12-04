import styles from './Settings.module.css'

/** Uma pessoa ou um banco na lista dos Ajustes. */
export function ItemRow({ name, color, info, onClick }: { name: string; color: string; info: string; onClick: () => void }) {
  return (
    <button type="button" className={styles.item} onClick={onClick}>
      <span className={styles.marca} style={{ background: color }} />
      <span className={styles.texto}>
        <strong>{name}</strong>
        <span>{info}</span>
      </span>
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
        <path d="M4 20h4L19 9l-4-4L4 16z" />
      </svg>
    </button>
  )
}
