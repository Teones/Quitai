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

const rgb = (color: string) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16))

export function isTooDark(color: string): boolean {
  const [r, g, b] = rgb(color)
  return 0.299 * r + 0.587 * g + 0.114 * b < 95
}

export function isSimilar(a: string, b: string): boolean {
  const other = rgb(b)
  return Math.hypot(...rgb(a).map((v, i) => v - other[i])) < 70
}

export const sameColor = (a: string, b: string) => a.toUpperCase() === b.toUpperCase()

/** Primeira cor sugerida ainda livre. */
export const freeColor = (used: string[]): string =>
  (PALETTE.find((p) => !used.some((u) => sameColor(u, p.color))) ?? PALETTE[0]).color
