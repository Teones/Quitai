import type { Cents } from './money.ts'

export const DEFAULT_TOLERANCE: Cents = 500

export interface Suggestion<T> {
  sum: Cents
  items: T[]
}

/**
 * "Quanto pagar?": até 3 combinações de contas mais próximas do valor disponível.
 * Pode passar até a tolerância, mas passar pesa três vezes mais que sobrar.
 */
export function suggestPayments<T>(
  items: T[],
  valueOf: (item: T) => Cents,
  available: Cents,
  tolerance: Cents = DEFAULT_TOLERANCE,
): Suggestion<T>[] {
  if (available <= 0) return []

  let total = 0
  for (const item of items) total += valueOf(item)
  const limit = Math.min(available + tolerance, total)

  // Para cada soma possível, guarda uma lista de contas que chega nela.
  const sums = new Map<Cents, T[]>([[0, []]])
  for (const item of items) {
    const value = valueOf(item)
    for (const [sum, chosen] of Array.from(sums)) {
      const next = sum + value
      if (next <= limit && !sums.has(next)) sums.set(next, [item, ...chosen])
    }
  }

  function distance(sum: Cents) {
    if (sum <= available) return available - sum
    return (sum - available) * 3
  }

  return Array.from(sums.keys())
    .filter((sum) => sum > 0)
    .sort((a, b) => distance(a) - distance(b))
    .slice(0, 3)
    .map((sum) => ({ sum, items: sums.get(sum)! }))
}
