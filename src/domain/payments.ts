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
    if (!occurrence) return p
    const share = occurrence.shares.find((s) => s.personId === ref.personId)
    if (!share) return p
    const next = change(share)
    if (next === share) return p
    const shares = occurrence.shares.map((s) => (s === share ? next : s))
    return putOccurrence(p, { ...occurrence, shares })
  })
}

function addPayment(share: Share, cents: Cents, date: IsoDate): Share {
  const settled = cents === remaining(share)
  return { ...share, payments: [...share.payments, { cents, date, settled }] }
}

export function markPaid(purchases: Purchase[], refs: AccountRef[], today: IsoDate): Purchase[] {
  let result = purchases
  for (const ref of refs) {
    result = updateShare(result, ref, (share) => {
      if (isPaid(share)) return share
      return addPayment(share, remaining(share), today)
    })
  }
  return result
}

/** Tira só a quitação; os abatimentos anteriores ficam. */
export function reopen(purchases: Purchase[], refs: AccountRef[]): Purchase[] {
  let result = purchases
  for (const ref of refs) {
    result = updateShare(result, ref, (share) => {
      if (!isPaid(share)) return share
      return { ...share, payments: share.payments.slice(0, -1) }
    })
  }
  return result
}

/** Valores fora do intervalo são ignorados. */
export function abate(purchases: Purchase[], ref: AccountRef, cents: Cents, today: IsoDate): Purchase[] {
  return updateShare(purchases, ref, (share) => {
    if (!Number.isInteger(cents) || cents <= 0 || cents > remaining(share)) return share
    return addPayment(share, cents, today)
  })
}

/** Remover um abatimento reabre a conta. */
export function removePayment(purchases: Purchase[], ref: AccountRef, index: number): Purchase[] {
  return updateShare(purchases, ref, (share) => {
    if (!share.payments[index]) return share
    const others = share.payments.filter((_, i) => i !== index)
    return { ...share, payments: others.map((p) => ({ ...p, settled: false })) }
  })
}
