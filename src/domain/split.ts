import type { Cents } from './money.ts'

export interface ShareInput {
  personId: string
  cents: Cents
}

/** Divide em partes iguais; os centavos que sobram vão para quem foi selecionado primeiro. */
export function splitEqually(total: Cents, personIds: string[]): ShareInput[] {
  const n = personIds.length
  return personIds.map((personId, i) => ({ personId, cents: Math.floor(total / n) + (i < total % n ? 1 : 0) }))
}

/** Positivo: falta distribuir. Negativo: passou. */
export const splitDifference = (total: Cents, shares: ShareInput[]): Cents =>
  total - shares.reduce((sum, s) => sum + s.cents, 0)

export const splitIsValid = (total: Cents, shares: ShareInput[]): boolean =>
  shares.length > 0 &&
  new Set(shares.map((s) => s.personId)).size === shares.length &&
  shares.every((s) => Number.isInteger(s.cents) && s.cents > 0) &&
  splitDifference(total, shares) === 0
