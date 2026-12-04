import { useEffect, type ReactNode } from 'react'
import styles from './Sheet.module.css'

/** Gaveta que sobe de baixo. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className={styles.fundo}>
      <button type="button" className={styles.fora} aria-label="Fechar" onClick={onClose} />
      <div className={styles.gaveta} role="dialog" aria-modal="true" aria-label={title}>
        <h2 className={styles.titulo}>{title}</h2>
        {children}
      </div>
    </div>
  )
}
