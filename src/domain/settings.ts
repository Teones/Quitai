import { isTooDark, PALETTE, sameColor } from './colors.ts'
import type { Bank } from './cycle.ts'
import type { Details, Occurrence, Purchase } from './purchase.ts'

export const MAX_ITEM_NAME = 20

export interface Person {
  id: string
  name: string
  color: string
}

export type ItemError = 'no-name' | 'duplicate-name' | 'bad-day' | 'dark-color' | 'duplicate-color'

function isValidDay(day: number) {
  return Number.isInteger(day) && day >= 1 && day <= 31
}

/**
 * Valida uma pessoa ou banco. Nomes não se repetem entre os do mesmo tipo (`sameKind`);
 * cores não se repetem entre pessoas e bancos (`all`), até as sugeridas acabarem.
 */
export function validateItem(item: Person | Bank, sameKind: (Person | Bank)[], all: (Person | Bank)[]): ItemError | null {
  const name = item.name.trim()
  if (!name || name.length > MAX_ITEM_NAME) return 'no-name'
  if (sameKind.some((x) => x.id !== item.id && x.name.toLowerCase() === name.toLowerCase())) return 'duplicate-name'
  if ('cycle' in item && item.cycle) {
    if (!isValidDay(item.cycle.closingDay) || !isValidDay(item.cycle.dueDay)) return 'bad-day'
  }
  if (isTooDark(item.color)) return 'dark-color'

  const others = all.filter((x) => x.id !== item.id)
  const isUsed = (color: string) => others.some((x) => sameColor(x.color, color))
  const hasFreeColor = PALETTE.some((p) => !isUsed(p.color))
  if (isUsed(item.color) && hasFreeColor) return 'duplicate-color'
  return null
}

function usesItem(p: Purchase, kind: 'person' | 'bank', id: string): boolean {
  let stored: Details[] | Occurrence[]
  if (p.kind === 'fixed') stored = [...p.rules, ...Object.values(p.saved).filter((o) => o !== null)]
  else stored = p.occurrences
  return stored.some((item) => {
    if (kind === 'bank') return item.bankId === id
    return item.shares.some((s) => s.personId === id)
  })
}

export type RemoveError = 'in-use' | 'last-one'

export function removalError(
  kind: 'person' | 'bank',
  id: string,
  count: number,
  purchases: Purchase[],
): RemoveError | null {
  if (purchases.some((p) => usesItem(p, kind, id))) return 'in-use'
  if (kind === 'person' && count < 2) return 'last-one'
  return null
}
