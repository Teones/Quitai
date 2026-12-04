/** Todo valor é um inteiro em centavos. */
export type Cents = number

/**
 * Lê "1.234,56", "1234,56", "12.50" ou "R$ 10".
 * Devolve null para negativo, texto ou formato ambíguo.
 */
export function parseCents(text: string): Cents | null {
  let t = text.trim().replace(/^R\$\s*/, '')
  if (/^[1-9]\d{0,2}(\.\d{3})+(,\d{1,2})?$/.test(t)) t = t.replace(/\./g, '')
  if (!/^\d{1,7}([.,]\d{1,2})?$/.test(t)) return null
  return Math.round(Number(t.replace(',', '.')) * 100)
}

export function formatCents(cents: Cents): string {
  return 'R$ ' + (cents / 100).toFixed(2).replace('.', ',')
}
