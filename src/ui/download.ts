/** Entrega um texto como arquivo baixado. */
export function downloadFile(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  // Alguns navegadores só começam a baixar depois do clique voltar.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
