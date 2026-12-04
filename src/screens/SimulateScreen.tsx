import { useState } from 'react'
import type { AppData } from '../data/appData.ts'
import { currentInvoice } from '../domain/cycle.ts'
import type { IsoDate, Month } from '../domain/dates.ts'
import type { Entry } from '../domain/invoice.ts'
import { parseCents } from '../domain/money.ts'
import { Chip } from '../ui/Chip.tsx'
import { SubHeader } from '../ui/SubHeader.tsx'
import ui from '../ui/ui.module.css'
import { InvoiceNav } from './InvoiceNav.tsx'
import { OptionCard } from './OptionCard.tsx'
import { simulateMessage, suggestFor, type Option } from './simulate.ts'
import styles from './SimulateScreen.module.css'

interface Props {
  data: AppData
  today: IsoDate
  /** null acompanha a fatura atual. */
  month: Month | null
  onMonth: (month: Month | null) => void
  onPay: (entries: Entry[]) => void
  onBack: () => void
}

export function SimulateScreen({ data, today, month, onMonth, onPay, onBack }: Props) {
  const [personId, setPersonId] = useState(data.people[0].id)
  const [text, setText] = useState('')
  /** null enquanto não se pede a sugestão. */
  const [options, setOptions] = useState<Option[] | null>(null)
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  const current = currentInvoice(data.banks, today)
  const shownMonth = month ?? current
  const available = parseCents(text) ?? 0
  const personName = data.people.find((p) => p.id === personId)?.name ?? '?'

  function clearOptions() {
    setOptions(null)
    setOpenIndex(null)
  }

  function suggest() {
    if (available === 0) return
    setOptions(suggestFor(data, shownMonth, personId, available))
    setOpenIndex(null)
  }

  return (
    <>
      <SubHeader title="Quanto pagar?" onBack={onBack} />
      <InvoiceNav
        month={shownMonth}
        isCurrent={shownMonth === current}
        onMonth={(next) => {
          clearOptions()
          onMonth(next)
        }}
      />
      <main className={`${ui.corpo} rolagem`}>
        <span className={ui.rotulo}>Quem está pagando</span>
        <div className={styles.pessoas}>
          {data.people.map((p) => (
            <Chip
              key={p.id}
              name={p.name}
              color={p.color}
              on={personId === p.id}
              onClick={() => {
                setPersonId(p.id)
                clearOptions()
              }}
            />
          ))}
        </div>
        <input
          className={ui.campo}
          inputMode="decimal"
          placeholder="Tem R$..."
          aria-label="Quanto a pessoa tem"
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            clearOptions()
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') suggest()
          }}
        />
        <button type="button" className={ui.primario} disabled={available === 0} onClick={suggest}>
          Sugerir
        </button>
        <span className={ui.rotulo}>{simulateMessage(personName, text, options)}</span>
        {options?.map((option, index) => (
          <OptionCard
            key={option.sum}
            option={option}
            available={available}
            open={openIndex === index}
            onToggle={() => setOpenIndex(openIndex === index ? null : index)}
            onUse={() => onPay(option.items)}
          />
        ))}
      </main>
    </>
  )
}
