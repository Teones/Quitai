import type { Cents } from './money.ts'

export interface ShareInput {
  personId: string
  cents: Cents
}

/** Os centavos que sobram vão para quem foi selecionado primeiro. */
export function splitEqually(total: Cents, personIds: string[]): ShareInput[] {
  const base = Math.floor(total / personIds.length)
  const leftover = total % personIds.length
  return personIds.map((personId, index) => {
    if (index < leftover) return { personId, cents: base + 1 }
    return { personId, cents: base }
  })
}

/** Positivo: falta distribuir. Negativo: passou. */
export function splitDifference(total: Cents, shares: ShareInput[]): Cents {
  let distributed = 0
  for (const share of shares) distributed += share.cents
  return total - distributed
}

export function splitIsValid(total: Cents, shares: ShareInput[]): boolean {
  if (shares.length === 0) return false
  const people = new Set(shares.map((s) => s.personId))
  if (people.size !== shares.length) return false
  if (!shares.every((s) => Number.isInteger(s.cents) && s.cents > 0)) return false
  return splitDifference(total, shares) === 0
}
