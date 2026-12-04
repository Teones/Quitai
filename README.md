# Quitaí

Fiz este app para trocar a planilha em que eu controlava as faturas do cartão. Ele mostra quem deve, quanto falta em cada fatura e o que já foi pago.

Site: https://quitai-app.web.app

<p>
  <img src="docs/inicio.png" width="260" alt="Tela inicial com a fatura do mês">
  <img src="docs/novo-gasto.png" width="260" alt="Cadastro de um gasto">
  <img src="docs/quanto-pagar.png" width="260" alt="Sugestões de quais compras pagar">
</p>

Os nomes e valores das imagens são inventados.

## O que dá para fazer

- Lançar compras únicas, parceladas ou fixas, divididas entre várias pessoas.
- Separar as faturas pelo dia de fechamento e de vencimento de cada banco.
- Marcar como pago, abater uma parte e ver o histórico.
- Descobrir quais compras pagar com um certo valor e gerar a cobrança para mandar no WhatsApp.
- Usar sem conta, com os dados só no aparelho, ou entrar com Google e sincronizar.
- Baixar backup e exportar CSV.

## Tecnologias

React, TypeScript e Vite, instalável como PWA. Login, banco de dados e hospedagem no Firebase. Testes com Vitest.

## Como rodar

Precisa do Node 24.

```sh
npm install
npm run dev
```

Em desenvolvimento, o endereço com `?exemplo` abre o app com dados de exemplo, sem salvar nada.

Sem configurar o Firebase, o app funciona no modo sem conta. Para ter login e nuvem, copie `.env.example` para `.env.local` e preencha com a configuração web do seu projeto Firebase, com o login do Google e o Firestore ativados.

## Testes

```sh
npm test               # regras de negócio e telas
npm run test:regras    # regras do Firestore, no emulador
```

O segundo comando precisa do [Firebase CLI](https://firebase.google.com/docs/cli) e do Java.

## Organização

- `src/domain`: regras de negócio, sem nada de tela. Os valores são sempre centavos inteiros.
- `src/data` e `src/cloud`: armazenamento no aparelho e na nuvem.
- `src/screens` e `src/ui`: telas e componentes.
- `firestore.rules`: cada pessoa só acessa os próprios dados.
