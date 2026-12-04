import { isSimilar, isTooDark, PALETTE, sameColor } from './colors.ts'
import type { Bank } from './cycle.ts'
import type { Details, Purchase } from './purchase.ts'

export const MAX_ITEM_NAME = 20

export interface Person {
  id: string
  name: string
  color: string
}

export type ItemError = 'no-name' | 'duplicate-name' | 'bad-day' | 'dark-color' | 'duplicate-color'

const validDay = (d: number) => Number.isInteger(d) && d >= 1 && d <= 31

/**
 * Valida uma pessoa ou banco. `all` são todas as pessoas e bancos (cores não se repetem
 * entre os dois); `sameKind` são os do mesmo tipo (nomes não se repetem).
 * Cor repetida só é aceita quando todas as sugeridas já estão em uso.
 */
export function validateItem(item: Person | Bank, sameKind: (Person | Bank)[], all: (Person | Bank)[]): ItemError | null {
  const name = item.name.trim()
  if (!name || name.length > MAX_ITEM_NAME) return 'no-name'
  if (sameKind.some((x) => x.id !== item.id && x.name.toLowerCase() === name.toLowerCase())) return 'duplicate-name'
  if ('cycle' in item && item.cycle && !(validDay(item.cycle.closingDay) && validDay(item.cycle.dueDay))) return 'bad-day'
  if (isTooDark(item.color)) return 'dark-color'
  const others = all.filter((x) => x.id !== item.id)
  const used = (color: string) => others.some((x) => sameColor(x.color, color))
  if (used(item.color) && PALETTE.some((p) => !used(p.color))) return 'duplicate-color'
  return null
}

/** Primeiro item com cor parecida, para avisar. */
export const similarTo = <T extends { id: string; color: string }>(item: T, all: T[]): T | undefined =>
  all.find((x) => x.id !== item.id && isSimilar(x.color, item.color))

/** Tudo o que está guardado numa compra, inclusive as regras de um fixo. */
function occurrencesOf(p: Purchase): Pick<Details, 'bankId' | 'shares'>[] {
  if (p.kind !== 'fixed') return p.occurrences
  return [...p.rules, ...Object.values(p.saved).filter((o) => o !== null)]
}

export type RemoveError = 'in-use' | 'last-one'

export function removalError(
  kind: 'person' | 'bank',
  id: string,
  count: number,
  purchases: Purchase[],
): RemoveError | null {
  const inUse = purchases
    .flatMap(occurrencesOf)
    .some((o) => (kind === 'bank' ? o.bankId === id : o.shares.some((s) => s.personId === id)))
  if (inUse) return 'in-use'
  return count < 2 ? 'last-one' : null
}
