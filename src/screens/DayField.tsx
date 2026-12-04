import ui from '../ui/ui.module.css'

export function DayField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label>
      <span className={ui.rotulo}>{label}</span>
      <input className={ui.campo} inputMode="numeric" maxLength={2} placeholder="1 a 31" value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  )
}
