import { isSimilar, isTooDark, PALETTE, sameColor } from '../domain/colors.ts'
import ui from '../ui/ui.module.css'
import styles from './Settings.module.css'

interface Item {
  name: string
  color: string
}

interface Props {
  color: string
  /** As outras pessoas e bancos, para saber quais cores estão em uso. */
  others: Item[]
  onChange: (color: string) => void
}

function ownerOf(color: string, others: Item[]) {
  return others.find((x) => sameColor(x.color, color))?.name
}

function colorMessage(color: string, others: Item[], anyFree: boolean) {
  if (isTooDark(color)) return 'Cor escura demais.'
  const owner = ownerOf(color, others)
  if (owner && anyFree) return `Cor também usada por ${owner}. Escolha outra.`
  if (owner) return `Cor também usada por ${owner}.`
  const similar = others.find((x) => isSimilar(x.color, color))
  if (similar) return `Atenção: parecida com a de ${similar.name}.`
  return 'Cor livre.'
}

function borderOf(color: string, selected: boolean) {
  if (!selected) return color
  if (color === '#FFFFFF') return 'var(--destaque)'
  return '#fff'
}

export function ColorPicker({ color, others, onChange }: Props) {
  const anyFree = PALETTE.some((p) => !ownerOf(p.color, others))

  return (
    <>
      <span className={ui.rotulo}>Cor (as apagadas já estão em uso)</span>
      <div className={styles.cores}>
        {PALETTE.map((p) => {
          const selected = sameColor(p.color, color)
          const owner = ownerOf(p.color, others)
          const blocked = Boolean(owner) && !selected && anyFree
          return (
            <button
              key={p.color}
              type="button"
              disabled={blocked}
              aria-pressed={selected}
              aria-label={owner ? `${p.name}, usada por ${owner}` : p.name}
              style={{ background: p.color, borderColor: borderOf(p.color, selected), opacity: blocked ? 0.25 : 1 }}
              onClick={() => onChange(p.color)}
            >
              {selected ? '✓' : ''}
            </button>
          )
        })}
      </div>
      <label className={styles.outra}>
        <strong>Outra cor</strong>
        <input type="color" value={color.toLowerCase()} onChange={(e) => onChange(e.target.value.toUpperCase())} />
      </label>
      <span className={ui.rotulo}>{colorMessage(color, others, anyFree)}</span>
    </>
  )
}
