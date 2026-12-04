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

export function deleteMessage(error: unknown) {
  const code = (error as { code?: string } | null)?.code ?? ''
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return 'Exclusão cancelada. Nada foi apagado.'
  if (code === 'auth/user-mismatch') return 'Escolha a mesma conta em que você está. Nada foi apagado.'
  if (code === 'auth/popup-blocked') return MESSAGES[code]
  return 'Não foi possível concluir a exclusão. Confira a internet e tente de novo.'
}
