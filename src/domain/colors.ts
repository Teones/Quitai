export const PALETTE = [
  { color: '#FF4D4D', name: 'vermelho' },
  { color: '#FF9F1C', name: 'laranja' },
  { color: '#FFE600', name: 'amarelo' },
  { color: '#2ECC40', name: 'verde' },
  { color: '#00E5FF', name: 'ciano' },
  { color: '#5C85FF', name: 'azul' },
  { color: '#B15CFF', name: 'roxo' },
  { color: '#FF4FC3', name: 'rosa' },
  { color: '#FFFFFF', name: 'branco' },
  { color: '#B07A4B', name: 'marrom' },
] as const

function rgb(color: string) {
  const red = parseInt(color.slice(1, 3), 16)
  const green = parseInt(color.slice(3, 5), 16)
  const blue = parseInt(color.slice(5, 7), 16)
  return { red, green, blue }
}

export function isTooDark(color: string): boolean {
  const { red, green, blue } = rgb(color)
  const brightness = 0.299 * red + 0.587 * green + 0.114 * blue
  return brightness < 95
}

export function isSimilar(a: string, b: string): boolean {
  const first = rgb(a)
  const second = rgb(b)
  const distance = Math.hypot(first.red - second.red, first.green - second.green, first.blue - second.blue)
  return distance < 70
}

export function sameColor(a: string, b: string): boolean {
  return a.toUpperCase() === b.toUpperCase()
}

/** Primeira cor sugerida ainda livre; se acabaram, repete a primeira. */
export function freeColor(used: string[]): string {
  const free = PALETTE.find((p) => !used.some((color) => sameColor(color, p.color)))
  if (free) return free.color
  return PALETTE[0].color
}
