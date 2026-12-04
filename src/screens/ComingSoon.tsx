import { SubHeader } from '../ui/SubHeader.tsx'
import styles from './ComingSoon.module.css'

/** Tela ainda não construída. */
export function ComingSoon({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <>
      <SubHeader title={title} onBack={onBack} />
      <main className={styles.corpo}>Esta tela ainda será construída.</main>
    </>
  )
}
