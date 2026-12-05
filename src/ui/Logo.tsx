import styles from './Logo.module.css'

/** Marca e nome do app. O desenho é o arquivo aprovado em logo/, copiado em public/. */
export function Logo({ size }: { size: 'grande' | 'media' | 'pequena' }) {
  return (
    <span className={`${styles.logo} ${styles[size]}`}>
      <img src="/icone.svg" alt="" />
      <span>
        quita<span className={styles.verde}>í</span>
      </span>
    </span>
  )
}
