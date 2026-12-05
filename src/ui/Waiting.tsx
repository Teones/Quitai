import { Logo } from './Logo.tsx'

/** Tela de espera, enquanto o app abre. */
export function Waiting({ text }: { text: string }) {
  return (
    <div className="mensagem">
      <Logo size="media" />
      <p>{text}</p>
    </div>
  )
}
