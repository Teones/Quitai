import { useState } from 'react'
import { SubHeader } from '../ui/SubHeader.tsx'
import ui from '../ui/ui.module.css'
import { whatsappLink } from './charge.ts'
import styles from './ChargeScreen.module.css'

export function ChargeScreen({ text, onBack }: { text: string; onBack: () => void }) {
  const [label, setLabel] = useState('Copiar texto')

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setLabel('Copiado!')
    } catch {
      // Sem permissão ou fora de HTTPS o navegador não deixa copiar.
      setLabel('Segure no texto para copiar')
    }
  }

  return (
    <>
      <SubHeader title="Cobrança" onBack={onBack} />
      <main className={`${ui.corpo} rolagem`}>
        <textarea className={styles.texto} aria-label="Texto" readOnly value={text} />
        <button type="button" className={ui.primario} onClick={copy}>
          {label}
        </button>
        <a className={styles.whatsapp} href={whatsappLink(text)} target="_blank" rel="noreferrer">
          Abrir no WhatsApp
        </a>
      </main>
    </>
  )
}
