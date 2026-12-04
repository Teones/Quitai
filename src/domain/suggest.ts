import type { Cents } from './money.ts'

export const DEFAULT_TOLERANCE: Cents = 500

export interface Suggestion<T> {
  sum: Cents
  items: T[]
}

type Node<T> = { item: T; next: Node<T> } | null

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
  const limit = Math.min(available + tolerance, items.reduce((sum, i) => sum + valueOf(i), 0))
  const sums = new Map<Cents, Node<T>>([[0, null]])
  for (const item of items) {
    const value = valueOf(item)
    for (const [sum, node] of Array.from(sums)) {
      if (sum + value <= limit && !sums.has(sum + value)) sums.set(sum + value, { item, next: node })
    }
  }
  const score = (s: Cents) => (s <= available ? available - s : (s - available) * 3)
  return [...sums.keys()]
    .filter((s) => s > 0)
    .sort((a, b) => score(a) - score(b))
    .slice(0, 3)
    .map((sum) => {
      const chosen: T[] = []
      for (let n = sums.get(sum) ?? null; n; n = n.next) chosen.push(n.item)
      return { sum, items: chosen }
    })
}
