const MESSAGES: Record<string, string> = {
  // Fechar a janela é uma desistência, não um erro.
  'auth/popup-closed-by-user': '',
  'auth/cancelled-popup-request': '',
  'auth/popup-blocked': 'O navegador bloqueou a janela de login. Libere os pop-ups e tente de novo.',
  'auth/network-request-failed': 'Sem internet. Entrar precisa de conexão.',
  'auth/unauthorized-domain': 'Este endereço não está autorizado para login.',
}

export function loginMessage(error: unknown) {
  const code = (error as { code?: string } | null)?.code ?? ''
  return MESSAGES[code] ?? 'Não foi possível entrar. Tente de novo.'
}
