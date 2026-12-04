import type { Cents } from './money.ts'

export const DEFAULT_TOLERANCE: Cents = 500

export interface Suggestion<T> {
  sum: Cents
  items: T[]
}

/** Como se chegou a uma soma: a última conta usada e a soma que havia antes dela. */
interface Step<T> {
  item: T
  previous: Cents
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

  // Guardar só o último passo de cada soma gasta muito menos memória que guardar a lista toda.
  const steps = new Map<Cents, Step<T> | null>([[0, null]])
  for (const item of items) {
    const value = valueOf(item)
    for (const sum of Array.from(steps.keys())) {
      const next = sum + value
      if (next <= limit && !steps.has(next)) steps.set(next, { item, previous: sum })
    }
  }

  function itemsOf(sum: Cents) {
    const chosen: T[] = []
    let step = steps.get(sum)
    while (step) {
      chosen.push(step.item)
      step = steps.get(step.previous)
    }
    return chosen
  }

  function distance(sum: Cents) {
    if (sum <= available) return available - sum
    return (sum - available) * 3
  }

  return Array.from(steps.keys())
    .filter((sum) => sum > 0)
    .sort((a, b) => distance(a) - distance(b))
    .slice(0, 3)
    .map((sum) => ({ sum, items: itemsOf(sum) }))
}
