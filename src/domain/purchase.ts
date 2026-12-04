import { addMonths, monthsBetween, shiftDate, type IsoDate, type Month } from './dates.ts'
import type { Cents } from './money.ts'
import { splitIsValid, type ShareInput } from './split.ts'

export const MAX_INSTALLMENTS = 48
export const MAX_NAME = 40

export interface Payment {
  cents: Cents
  date: IsoDate
  /** Registrado por "marcar pago" ou pelo abatimento que completou o valor. */
  settled: boolean
}

export interface Share extends ShareInput {
  payments: Payment[]
}

/** O que se repete em cada fatura de uma compra. Em parcelados, o valor é o de cada parcela. */
export interface Details {
  date: IsoDate
  name: string
  bankId: string
  shares: ShareInput[]
}

export interface Occurrence {
  /** Número da parcela ("1", "2"…) ou, em fixos, o mês da fatura. */
  key: string
  invoice: Month
  date: IsoDate
  name: string
  bankId: string
  shares: Share[]
}

/** Trecho de um fixo: vale da fatura `from` até a próxima regra. */
export interface Rule extends Details {
  from: Month
  /** Fatura à qual `date` corresponde; as outras datas são contadas a partir dela. */
  anchor: Month
}

export type Purchase =
  | { id: string; kind: 'single'; occurrences: Occurrence[] }
  | { id: string; kind: 'installment'; count: number; occurrences: Occurrence[] }
  | {
      id: string
      kind: 'fixed'
      rules: Rule[]
      /** Última fatura em que o fixo vale; sem ela, não tem fim. */
      end?: Month
      /** Faturas gravadas: pagas, abatidas ou editadas; null é excluída. */
      saved: Record<Month, Occurrence | null>
    }

export type NewPurchase = Details & { id: string; invoice: Month } & (
    | { kind: 'single' | 'fixed' }
    | { kind: 'installment'; count: number }
  )

export type Result<T, E extends string> = { ok: true; value: T } | { ok: false; error: E }

const fresh = (shares: ShareInput[]): Share[] => shares.map((s) => ({ ...s, payments: [] }))

export const paidCents = (share: Share): Cents => share.payments.reduce((sum, p) => sum + p.cents, 0)
export const remaining = (share: Share): Cents => share.cents - paidCents(share)
export const isPaid = (share: Share): boolean => remaining(share) === 0
const anyPaid = (o: Occurrence) => o.shares.some(isPaid)

export const totalOf = (shares: ShareInput[]): Cents => shares.reduce((sum, s) => sum + s.cents, 0)

export function detailsAreValid(d: Details): boolean {
  return (
    d.name.trim().length > 0 &&
    d.name.trim().length <= MAX_NAME &&
    /^\d{4}-\d{2}-\d{2}$/.test(d.date) &&
    d.bankId !== '' &&
    splitIsValid(totalOf(d.shares), d.shares)
  )
}

export function createPurchase(input: NewPurchase): Purchase {
  if (!detailsAreValid(input)) throw new Error('Compra inválida')
  const { id, invoice, date, bankId, shares } = input
  const name = input.name.trim()
  if (input.kind === 'fixed') {
    return { id, kind: 'fixed', rules: [{ from: invoice, anchor: invoice, date, name, bankId, shares }], saved: {} }
  }
  const count = input.kind === 'installment' ? input.count : 1
  if (input.kind === 'installment' && !(Number.isInteger(count) && count >= 2 && count <= MAX_INSTALLMENTS)) {
    throw new Error('Parcelas devem ser de 2 a 48')
  }
  const occurrences = Array.from({ length: count }, (_, i) => ({
    key: String(i + 1),
    invoice: addMonths(invoice, i),
    date,
    name,
    bankId,
    shares: fresh(shares),
  }))
  return input.kind === 'installment'
    ? { id, kind: 'installment', count, occurrences }
    : { id, kind: 'single', occurrences }
}

type Fixed = Extract<Purchase, { kind: 'fixed' }>

const ruleAt = (p: Fixed, invoice: Month): Rule | undefined => p.rules.findLast((r) => r.from <= invoice)

function fromRule(rule: Rule, invoice: Month): Occurrence {
  return {
    key: invoice,
    invoice,
    date: shiftDate(rule.date, monthsBetween(rule.anchor, invoice)),
    name: rule.name,
    bankId: rule.bankId,
    shares: fresh(rule.shares),
  }
}

function fixedOccurrence(p: Fixed, invoice: Month): Occurrence | null {
  if (invoice in p.saved) return p.saved[invoice]
  const rule = ruleAt(p, invoice)
  if (!rule || (p.end !== undefined && invoice > p.end)) return null
  return fromRule(rule, invoice)
}

export function occurrencesIn(p: Purchase, invoice: Month): Occurrence[] {
  if (p.kind !== 'fixed') return p.occurrences.filter((o) => o.invoice === invoice)
  const o = fixedOccurrence(p, invoice)
  return o ? [o] : []
}

export function findOccurrence(p: Purchase, key: string): Occurrence | null {
  if (p.kind === 'fixed') return fixedOccurrence(p, key)
  return p.occurrences.find((o) => o.key === key) ?? null
}

export function firstInvoice(p: Purchase): Month {
  const months = p.kind === 'fixed' ? [p.rules[0].from, ...Object.keys(p.saved)] : p.occurrences.map((o) => o.invoice)
  return months.reduce((a, b) => (a < b ? a : b))
}

/** Grava uma fatura alterada. */
export function putOccurrence(p: Purchase, occurrence: Occurrence): Purchase {
  if (p.kind === 'fixed') return { ...p, saved: { ...p.saved, [occurrence.key]: occurrence } }
  return { ...p, occurrences: p.occurrences.map((o) => (o.key === occurrence.key ? occurrence : o)) }
}

/** Faturas gravadas depois de `key` (em fixos, as não gravadas não têm pagamento). */
function laterStored(p: Purchase, key: string): Occurrence[] {
  if (p.kind !== 'fixed') return p.occurrences.filter((o) => Number(o.key) > Number(key))
  return Object.values(p.saved).filter((o): o is Occurrence => o !== null && o.key > key)
}

export const isRecurring = (p: Purchase, key: string): boolean =>
  p.kind === 'fixed' ? p.end === undefined || key < p.end || laterStored(p, key).length > 0 : laterStored(p, key).length > 0

export type Scope = 'this' | 'onward'

/** Pessoas que perdem alguma cobrança com a exclusão, para o aviso de confirmação. */
export function affectedPeople(p: Purchase, key: string, scope: Scope): string[] {
  const target = findOccurrence(p, key)
  if (!target) return []
  const ids = new Set(target.shares.map((s) => s.personId))
  if (scope === 'onward') {
    for (const o of laterStored(p, key)) for (const s of o.shares) if (!isPaid(s)) ids.add(s.personId)
    if (p.kind === 'fixed') {
      for (const r of p.rules) if (r.from > key) for (const s of r.shares) ids.add(s.personId)
    }
  }
  return [...ids]
}

/**
 * Exclui a compra inteira nesta fatura. "Desta em diante" também tira as seguintes,
 * preservando o que já foi pago nelas. Devolve null se não sobrar nada.
 */
export function removePurchase(p: Purchase, key: string, scope: Scope): Purchase | null {
  const keepPaid = (o: Occurrence): Occurrence | null => {
    const shares = o.shares.filter(isPaid)
    return shares.length ? { ...o, shares } : null
  }
  if (p.kind !== 'fixed') {
    const occurrences = p.occurrences.flatMap((o) => {
      if (o.key === key) return []
      if (scope === 'this' || Number(o.key) < Number(key)) return [o]
      return keepPaid(o) ?? []
    })
    return occurrences.length ? { ...p, occurrences } : null
  }
  if (scope === 'this') {
    const next = { ...p, saved: { ...p.saved, [key]: null } }
    return isEmptyFixed(next) ? null : next
  }
  const saved: Fixed['saved'] = {}
  for (const [month, o] of Object.entries(p.saved)) {
    if (month < key) saved[month] = o
    else if (month > key && o) {
      const kept = keepPaid(o)
      if (kept) saved[month] = kept
    }
  }
  const before = addMonths(key, -1)
  const end = p.end !== undefined && p.end < before ? p.end : before
  const next = { ...p, end, saved, rules: p.rules.filter((r) => r.from <= end) }
  if (next.rules.length === 0) next.rules = [p.rules[0]]
  return isEmptyFixed(next) ? null : next
}

function isEmptyFixed(p: Fixed): boolean {
  if (p.end === undefined) return false
  if (Object.values(p.saved).some((o) => o !== null)) return false
  for (let m = p.rules[0].from; m <= p.end; m = addMonths(m, 1)) if (fixedOccurrence(p, m)) return false
  return true
}

export interface Edit extends Details {
  /** Quantos meses a fatura anda em relação à atual (ex.: 1 ao marcar "Próxima fatura"). */
  invoiceShift: number
}

export type EditError =
  | 'invalid'
  | 'not-found'
  | 'someone-paid'
  | 'later-paid'
  | 'payments-conflict'
  | 'overlaps-earlier'

/** Refaz as partes de uma fatura mantendo os abatimentos; null se algum não couber. */
function rebuild(old: Occurrence, shares: ShareInput[]): Share[] | null {
  const next = shares.map((s) => ({ ...s, payments: old.shares.find((x) => x.personId === s.personId)?.payments ?? [] }))
  const lost = old.shares.some((o) => o.payments.length > 0 && !next.some((s) => s.personId === o.personId))
  const overflow = next.some((s) => s.payments.length > 0 && remaining(s) <= 0)
  return lost || overflow ? null : next
}

/** Edita desta fatura em diante, sem mexer nas que têm alguém pago. */
export function editPurchase(p: Purchase, key: string, edit: Edit): Result<Purchase, EditError> {
  const fail = (error: EditError) => ({ ok: false, error }) as const
  if (!detailsAreValid(edit)) return fail('invalid')
  const target = findOccurrence(p, key)
  if (!target) return fail('not-found')
  if (anyPaid(target)) return fail('someone-paid')
  const { date, bankId, shares, invoiceShift } = edit
  const name = edit.name.trim()
  const moved = invoiceShift !== 0 || date !== target.date
  if (moved && laterStored(p, key).some(anyPaid)) return fail('later-paid')

  if (p.kind !== 'fixed') {
    const occurrences: Occurrence[] = []
    for (const o of p.occurrences) {
      if (Number(o.key) < Number(key) || anyPaid(o)) {
        occurrences.push(o)
        continue
      }
      const rebuilt = rebuild(o, shares)
      if (!rebuilt) return fail('payments-conflict')
      occurrences.push({ ...o, invoice: addMonths(o.invoice, invoiceShift), date, name, bankId, shares: rebuilt })
    }
    return { ok: true, value: { ...p, occurrences } }
  }

  // Um fixo tem uma cobrança por fatura: não pode recuar sobre a anterior.
  if (invoiceShift < 0) {
    for (let i = invoiceShift; i < 0; i++) if (fixedOccurrence(p, addMonths(key, i))) return fail('overlaps-earlier')
  }
  const old = ruleAt(p, key) ?? p.rules[0]
  const from = addMonths(key, invoiceShift)
  // Sem mudar data nem fatura, mantém a âncora: assim o dia 31 não vira 28 depois de fevereiro.
  const keepAnchor = invoiceShift === 0 && date === fromRule(old, key).date
  const rule: Rule = keepAnchor
    ? { from, anchor: old.anchor, date: old.date, name, bankId, shares }
    : { from, anchor: from, date, name, bankId, shares }

  const saved: Fixed['saved'] = {}
  for (const [month, o] of Object.entries(p.saved)) {
    if (month < key || (o && anyPaid(o))) {
      // Ao recuar, as exclusões antigas no caminho deixam de valer.
      if (month < key && month >= from) continue
      saved[month] = o
      continue
    }
    const to = addMonths(month, invoiceShift)
    if (o === null) {
      saved[to] = null
      continue
    }
    const rebuilt = rebuild(o, shares)
    if (!rebuilt) return fail('payments-conflict')
    saved[to] = { ...fromRule(rule, to), shares: rebuilt }
  }
  // Ao adiar, as faturas puladas ficam sem cobrança.
  for (let i = 0; i < invoiceShift; i++) saved[addMonths(key, i)] = null
  const rules = [...p.rules.filter((r) => r.from < key && r.from < from), rule]
  const end = p.end === undefined ? undefined : addMonths(p.end, invoiceShift)
  return { ok: true, value: { ...p, rules, saved, end } }
}
