import { useEffect } from 'react'
import type { AppData } from '../data/appData.ts'
import { Chip } from '../ui/Chip.tsx'
import ui from '../ui/ui.module.css'
import styles from './FilterSheet.module.css'
import type { HomeFilters } from './homeView.ts'

interface Props {
  data: AppData
  filters: HomeFilters
  onChange: (change: Partial<HomeFilters>) => void
  onClose: () => void
}

export function FilterSheet({ data, filters, onChange, onClose }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className={styles.fundo}>
      <button type="button" className={styles.fora} aria-label="Fechar filtros" onClick={onClose} />
      <div className={styles.gaveta} role="dialog" aria-modal="true" aria-label="Filtros">
        <h2 className={styles.titulo}>Filtros</h2>
        <span className={styles.rotulo}>Pessoa</span>
        <div className={styles.opcoes}>
          <Chip name="Todos" on={!filters.personId} onClick={() => onChange({ personId: '' })} />
          {data.people.map((p) => (
            <Chip key={p.id} name={p.name} color={p.color} on={filters.personId === p.id} onClick={() => onChange({ personId: p.id })} />
          ))}
        </div>
        <span className={styles.rotulo}>Banco</span>
        <div className={styles.opcoes}>
          <Chip name="Bancos" on={!filters.bankId} onClick={() => onChange({ bankId: '' })} />
          {data.banks.map((b) => (
            <Chip key={b.id} name={b.name} color={b.color} on={filters.bankId === b.id} onClick={() => onChange({ bankId: b.id })} />
          ))}
        </div>
        <div className={styles.acoes}>
          <button type="button" className={ui.botao} onClick={() => onChange({ query: '', personId: '', bankId: '' })}>
            Limpar
          </button>
          <button type="button" className={ui.primario} onClick={onClose}>
            Ver resultados
          </button>
        </div>
      </div>
    </div>
  )
}
