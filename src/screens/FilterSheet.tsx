import type { AppData } from '../data/appData.ts'
import { Chip } from '../ui/Chip.tsx'
import { Sheet } from '../ui/Sheet.tsx'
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
  return (
    <Sheet title="Filtros" onClose={onClose}>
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
    </Sheet>
  )
}
