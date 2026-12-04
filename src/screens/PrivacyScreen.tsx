import { contact } from '../account/contact.ts'
import { SubHeader } from '../ui/SubHeader.tsx'
import ui from '../ui/ui.module.css'
import styles from './PrivacyScreen.module.css'

export function PrivacyScreen({ onBack }: { onBack: () => void }) {
  return (
    <>
      <SubHeader title="Privacidade" onBack={onBack} />
      <main className={`${ui.corpo} ${styles.texto} rolagem`}>
        <h2>O que é guardado</h2>
        <p>
          O que você lança: nomes de pessoas, bancos e dias de fatura, compras, valores e pagamentos. Isso pode incluir nomes de amigos e quanto
          devem. Ao entrar com Google, também seu nome, e-mail e foto da conta.
        </p>

        <h2>Para quê</h2>
        <p>Só para controlar as faturas e mostrar seus dados nos seus aparelhos. O app não tem anúncios nem ferramenta de análise de uso.</p>

        <h2>Onde fica</h2>
        <p>Sem conta: só neste aparelho.</p>
        <p>
          Com conta: no banco de dados do Firebase (Google), criado na região de São Paulo, com uma cópia no aparelho. O login é feito pelo
          Firebase Authentication, que processa os dados nos Estados Unidos, incluindo e-mail, endereço IP e identificação do navegador. A
          hospedagem do site, também do Google, registra o endereço IP de quem acessa.
        </p>

        <h2>Quem consegue ver</h2>
        <p>Cada conta só acessa os próprios dados pelo app. O dono do projeto consegue ver o banco de dados pelo console do Firebase.</p>
        <p>"Abrir no WhatsApp" envia o texto da cobrança ao WhatsApp, só quando você toca no botão.</p>

        <h2>Como apagar</h2>
        <p>
          Com conta: Ajustes → Excluir minha conta e dados. Segundo o Google, os dados de login saem dos sistemas e das cópias de segurança dele
          em até 180 dias. Sem conta: limpe os dados deste site no navegador.
        </p>

        <h2>Responsável e contato</h2>
        {contact.email && (
          <p>
            {contact.name && `${contact.name} · `}
            <a href={`mailto:${contact.email}`}>{contact.email}</a>
          </p>
        )}
        {!contact.email && <p>Fale com quem publicou este site.</p>}
      </main>
    </>
  )
}
