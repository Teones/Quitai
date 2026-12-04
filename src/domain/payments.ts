import type { IsoDate } from './dates.ts'
import type { Cents } from './money.ts'
import { findOccurrence, isPaid, putOccurrence, remaining, type Purchase, type Share } from './purchase.ts'

/** A conta de uma pessoa em uma fatura de uma compra. */
export interface AccountRef {
  purchaseId: string
  key: string
  personId: string
}

function updateShare(purchases: Purchase[], ref: AccountRef, change: (share: Share) => Share): Purchase[] {
  return purchases.map((p) => {
    if (p.id !== ref.purchaseId) return p
    const occurrence = findOccurrence(p, ref.key)
    const share = occurrence?.shares.find((s) => s.personId === ref.personId)
    if (!occurrence || !share) return p
    const next = change(share)
    if (next === share) return p
    return putOccurrence(p, { ...occurrence, shares: occurrence.shares.map((s) => (s === share ? next : s)) })
  })
}

export function markPaid(purchases: Purchase[], refs: AccountRef[], today: IsoDate): Purchase[] {
  return refs.reduce(
    (list, ref) =>
      updateShare(list, ref, (s) =>
        isPaid(s) ? s : { ...s, payments: [...s.payments, { cents: remaining(s), date: today, settled: true }] },
      ),
    purchases,
  )
}

/** Tira só a quitação; os abatimentos anteriores ficam. */
export function reopen(purchases: Purchase[], refs: AccountRef[]): Purchase[] {
  return refs.reduce(
    (list, ref) => updateShare(list, ref, (s) => (isPaid(s) ? { ...s, payments: s.payments.slice(0, -1) } : s)),
    purchases,
  )
}

/** Abate parte do que falta. Valores fora do intervalo são ignorados. */
export function abate(purchases: Purchase[], ref: AccountRef, cents: Cents, today: IsoDate): Purchase[] {
  return updateShare(purchases, ref, (s) =>
    Number.isInteger(cents) && cents > 0 && cents <= remaining(s)
      ? { ...s, payments: [...s.payments, { cents, date: today, settled: cents === remaining(s) }] }
      : s,
  )
}

/** Remover um abatimento reabre a conta. */
export function removePayment(purchases: Purchase[], ref: AccountRef, index: number): Purchase[] {
  return updateShare(purchases, ref, (s) =>
    s.payments[index]
      ? { ...s, payments: s.payments.filter((_, i) => i !== index).map((p) => ({ ...p, settled: false })) }
      : s,
  )
}
