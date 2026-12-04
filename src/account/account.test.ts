import { describe, expect, it } from 'vitest'
import { loginMessage } from './loginMessage.ts'
import { startView } from './startView.ts'

const base = { available: true, localOnly: false, state: 'ready' as const, user: null }
const ana = { id: '1', name: 'Ana', email: 'ana@exemplo.com' }

describe('abertura do app', () => {
  it('primeira vez: tela de entrada', () => expect(startView(base)).toBe('welcome'))
  it('espera saber se já há alguém logado', () => expect(startView({ ...base, state: 'loading' })).toBe('loading'))
  it('logado vai direto', () => expect(startView({ ...base, user: ana })).toBe('app'))
  it('sem conta vai direto, sem esperar o login', () => {
    expect(startView({ ...base, localOnly: true, state: 'loading' })).toBe('app')
  })
  it('sem login configurado, não há tela de entrada', () => {
    expect(startView({ ...base, available: false, state: 'loading' })).toBe('app')
  })
  it('se o login não carregar, ainda dá para usar sem conta', () => {
    expect(startView({ ...base, state: 'failed' })).toBe('welcome')
  })
})

describe('mensagens do login', () => {
  it('não reclama de quem fechou a janela', () => {
    expect(loginMessage({ code: 'auth/popup-closed-by-user' })).toBe('')
  })
  it('explica a falta de internet', () => {
    expect(loginMessage({ code: 'auth/network-request-failed' })).toContain('Sem internet')
  })
  it('tem uma mensagem para o resto', () => {
    expect(loginMessage(new Error('x'))).toBe('Não foi possível entrar. Tente de novo.')
    expect(loginMessage(null)).toBe('Não foi possível entrar. Tente de novo.')
  })
})
