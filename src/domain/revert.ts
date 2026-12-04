import type { Purchase } from './purchase.ts'

/**
 * Desfaz só o que uma ação mudou (de `before` para `after`). O que chegou de outro
 * aparelho nesse meio tempo continua como está.
 */
export function revert(current: Purchase[], before: Purchase[], after: Purchase[]): Purchase[] {
  const wasChanged = (id: string) => before.find((p) => p.id === id) !== after.find((p) => p.id === id)

  const result: Purchase[] = []
  for (const old of before) {
    const now = current.find((p) => p.id === old.id)
    if (wasChanged(old.id)) result.push(old)
    else if (now) result.push(now)
  }
  for (const now of current) {
    const isNew = !before.some((p) => p.id === now.id)
    if (isNew && !wasChanged(now.id)) result.push(now)
  }
  return result
}
