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

export interface SinglePurchase {
  id: string
  kind: 'single'
  occurrences: Occurrence[]
}

export interface InstallmentPurchase {
  id: string
  kind: 'installment'
  count: number
  occurrences: Occurrence[]
}

export interface FixedPurchase {
  id: string
  kind: 'fixed'
  rules: Rule[]
  /** Última fatura em que o fixo vale; sem ela, não tem fim. */
  end?: Month
  /** Faturas gravadas: pagas, abatidas ou editadas; null é excluída. */
  saved: Record<Month, Occurrence | null>
}

export type Purchase = SinglePurchase | InstallmentPurchase | FixedPurchase

export interface NewPurchase extends Details {
  id: string
  invoice: Month
  kind: Purchase['kind']
  /** Número de parcelas, só para parcelados. */
  count?: number
}

function withoutPayments(shares: ShareInput[]): Share[] {
  return shares.map((s) => ({ ...s, payments: [] }))
}

export function paidCents(share: Share): Cents {
  let total = 0
  for (const payment of share.payments) total += payment.cents
  return total
}

export function remaining(share: Share): Cents {
  return share.cents - paidCents(share)
}

export function isPaid(share: Share): boolean {
  return remaining(share) === 0
}

function anyPaid(occurrence: Occurrence) {
  return occurrence.shares.some(isPaid)
}

export function totalOf(shares: ShareInput[]): Cents {
  let total = 0
  for (const share of shares) total += share.cents
  return total
}

export function detailsAreValid(d: Details): boolean {
  const name = d.name.trim()
  if (name.length === 0 || name.length > MAX_NAME) return false
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.date)) return false
  if (d.bankId === '') return false
  return splitIsValid(totalOf(d.shares), d.shares)
}

function installments(input: NewPurchase, count: number): Occurrence[] {
  const occurrences: Occurrence[] = []
  for (let i = 0; i < count; i++) {
    occurrences.push({
      key: String(i + 1),
      invoice: addMonths(input.invoice, i),
      date: input.date,
      name: input.name.trim(),
      bankId: input.bankId,
      shares: withoutPayments(input.shares),
    })
  }
  return occurrences
}

export function createPurchase(input: NewPurchase): Purchase {
  if (!detailsAreValid(input)) throw new Error('Compra inválida')
  const { id, invoice, date, bankId, shares } = input

  if (input.kind === 'fixed') {
    const rule = { from: invoice, anchor: invoice, date, name: input.name.trim(), bankId, shares }
    return { id, kind: 'fixed', rules: [rule], saved: {} }
  }
  if (input.kind === 'single') {
    return { id, kind: 'single', occurrences: installments(input, 1) }
  }
  const count = input.count ?? 0
  if (!Number.isInteger(count) || count < 2 || count > MAX_INSTALLMENTS) {
    throw new Error('Parcelas devem ser de 2 a 48')
  }
  return { id, kind: 'installment', count, occurrences: installments(input, count) }
}

function ruleAt(p: FixedPurchase, invoice: Month): Rule | undefined {
  return p.rules.findLast((r) => r.from <= invoice)
}

function fromRule(rule: Rule, invoice: Month): Occurrence {
  return {
    key: invoice,
    invoice,
    date: shiftDate(rule.date, monthsBetween(rule.anchor, invoice)),
    name: rule.name,
    bankId: rule.bankId,
    shares: withoutPayments(rule.shares),
  }
}

function fixedOccurrence(p: FixedPurchase, invoice: Month): Occurrence | null {
  if (invoice in p.saved) return p.saved[invoice]
  if (p.end !== undefined && invoice > p.end) return null
  const rule = ruleAt(p, invoice)
  if (!rule) return null
  return fromRule(rule, invoice)
}

export function occurrencesIn(p: Purchase, invoice: Month): Occurrence[] {
  if (p.kind !== 'fixed') return p.occurrences.filter((o) => o.invoice === invoice)
  const occurrence = fixedOccurrence(p, invoice)
  if (!occurrence) return []
  return [occurrence]
}

export function findOccurrence(p: Purchase, key: string): Occurrence | null {
  if (p.kind === 'fixed') return fixedOccurrence(p, key)
  return p.occurrences.find((o) => o.key === key) ?? null
}

export function firstInvoice(p: Purchase): Month {
  if (p.kind === 'fixed') return [p.rules[0].from, ...Object.keys(p.saved)].sort()[0]
  return p.occurrences.map((o) => o.invoice).sort()[0]
}

export function putOccurrence(p: Purchase, occurrence: Occurrence): Purchase {
  if (p.kind === 'fixed') return { ...p, saved: { ...p.saved, [occurrence.key]: occurrence } }
  return { ...p, occurrences: p.occurrences.map((o) => (o.key === occurrence.key ? occurrence : o)) }
}

/** Faturas gravadas depois de `key` (em fixos, as não gravadas não têm pagamento). */
function laterStored(p: Purchase, key: string): Occurrence[] {
  if (p.kind !== 'fixed') return p.occurrences.filter((o) => Number(o.key) > Number(key))
  const later: Occurrence[] = []
  for (const occurrence of Object.values(p.saved)) {
    if (occurrence && occurrence.key > key) later.push(occurrence)
  }
  return later
}

export function isRecurring(p: Purchase, key: string): boolean {
  if (p.kind === 'fixed' && (p.end === undefined || key < p.end)) return true
  return laterStored(p, key).length > 0
}

export type Scope = 'this' | 'onward'

/** Pessoas que perdem alguma cobrança com a exclusão, para o aviso de confirmação. */
export function affectedPeople(p: Purchase, key: string, scope: Scope): string[] {
  const target = findOccurrence(p, key)
  if (!target) return []
  const ids = new Set(target.shares.map((s) => s.personId))
  if (scope === 'this') return Array.from(ids)

  for (const occurrence of laterStored(p, key)) {
    for (const share of occurrence.shares) {
      if (!isPaid(share)) ids.add(share.personId)
    }
  }
  if (p.kind === 'fixed') {
    for (const rule of p.rules.filter((r) => r.from > key)) {
      for (const share of rule.shares) ids.add(share.personId)
    }
  }
  return Array.from(ids)
}

function onlyPaid(occurrence: Occurrence): Occurrence | null {
  const shares = occurrence.shares.filter(isPaid)
  if (shares.length === 0) return null
  return { ...occurrence, shares }
}

function removeInstallments(p: SinglePurchase | InstallmentPurchase, key: string, scope: Scope): Purchase | null {
  const occurrences: Occurrence[] = []
  for (const occurrence of p.occurrences) {
    if (occurrence.key === key) continue
    if (scope === 'this' || Number(occurrence.key) < Number(key)) {
      occurrences.push(occurrence)
      continue
    }
    const paid = onlyPaid(occurrence)
    if (paid) occurrences.push(paid)
  }
  if (occurrences.length === 0) return null
  return { ...p, occurrences }
}

function isEmptyFixed(p: FixedPurchase): boolean {
  if (p.end === undefined) return false
  if (Object.values(p.saved).some((o) => o !== null)) return false
  for (let month = p.rules[0].from; month <= p.end; month = addMonths(month, 1)) {
    if (fixedOccurrence(p, month)) return false
  }
  return true
}

function endFixed(p: FixedPurchase, key: string): FixedPurchase {
  const saved: FixedPurchase['saved'] = {}
  for (const [month, occurrence] of Object.entries(p.saved)) {
    if (month < key) saved[month] = occurrence
    if (month > key && occurrence) {
      const paid = onlyPaid(occurrence)
      if (paid) saved[month] = paid
    }
  }
  let end = addMonths(key, -1)
  if (p.end !== undefined && p.end < end) end = p.end
  let rules = p.rules.filter((r) => r.from <= end)
  // A primeira regra fica mesmo sem uso: ela marca onde o fixo começou.
  if (rules.length === 0) rules = [p.rules[0]]
  return { ...p, end, saved, rules }
}

/**
 * Exclui a compra inteira nesta fatura. "Desta em diante" também tira as seguintes,
 * preservando o que já foi pago nelas. Devolve null se não sobrar nada.
 */
export function removePurchase(p: Purchase, key: string, scope: Scope): Purchase | null {
  if (p.kind !== 'fixed') return removeInstallments(p, key, scope)

  let next: FixedPurchase
  if (scope === 'this') next = { ...p, saved: { ...p.saved, [key]: null } }
  else next = endFixed(p, key)

  if (isEmptyFixed(next)) return null
  return next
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

export type EditResult = { ok: true; value: Purchase } | { ok: false; error: EditError }

function failed(error: EditError): EditResult {
  return { ok: false, error }
}

/** Refaz as partes de uma fatura mantendo os abatimentos; null se algum não couber. */
function rebuildShares(old: Occurrence, shares: ShareInput[]): Share[] | null {
  const next = shares.map((s) => {
    const before = old.shares.find((x) => x.personId === s.personId)
    return { ...s, payments: before?.payments ?? [] }
  })
  for (const before of old.shares) {
    const removed = !next.some((s) => s.personId === before.personId)
    if (removed && before.payments.length > 0) return null
  }
  if (next.some((s) => s.payments.length > 0 && remaining(s) <= 0)) return null
  return next
}

function editInstallments(p: SinglePurchase | InstallmentPurchase, key: string, edit: Edit): EditResult {
  const occurrences: Occurrence[] = []
  for (const occurrence of p.occurrences) {
    if (Number(occurrence.key) < Number(key) || anyPaid(occurrence)) {
      occurrences.push(occurrence)
      continue
    }
    const shares = rebuildShares(occurrence, edit.shares)
    if (!shares) return failed('payments-conflict')
    occurrences.push({
      ...occurrence,
      invoice: addMonths(occurrence.invoice, edit.invoiceShift),
      date: edit.date,
      name: edit.name.trim(),
      bankId: edit.bankId,
      shares,
    })
  }
  return { ok: true, value: { ...p, occurrences } }
}

function newRule(p: FixedPurchase, key: string, edit: Edit): Rule {
  const from = addMonths(key, edit.invoiceShift)
  const details = { name: edit.name.trim(), bankId: edit.bankId, shares: edit.shares }
  const old = ruleAt(p, key) ?? p.rules[0]
  // Sem mudar data nem fatura, mantém a âncora: assim o dia 31 não vira 28 depois de fevereiro.
  const sameDate = edit.invoiceShift === 0 && edit.date === fromRule(old, key).date
  if (sameDate) return { ...details, from, anchor: old.anchor, date: old.date }
  return { ...details, from, anchor: from, date: edit.date }
}

function editFixed(p: FixedPurchase, key: string, edit: Edit): EditResult {
  // Um fixo tem uma cobrança por fatura: não pode recuar sobre a anterior.
  for (let i = edit.invoiceShift; i < 0; i++) {
    if (fixedOccurrence(p, addMonths(key, i))) return failed('overlaps-earlier')
  }
  const rule = newRule(p, key, edit)

  const saved: FixedPurchase['saved'] = {}
  for (const [month, occurrence] of Object.entries(p.saved)) {
    // Ao recuar, as exclusões antigas no caminho deixam de valer.
    if (month < key && month >= rule.from) continue
    if (month < key || (occurrence && anyPaid(occurrence))) {
      saved[month] = occurrence
      continue
    }
    const target = addMonths(month, edit.invoiceShift)
    if (!occurrence) {
      saved[target] = null
      continue
    }
    const shares = rebuildShares(occurrence, edit.shares)
    if (!shares) return failed('payments-conflict')
    saved[target] = { ...fromRule(rule, target), shares }
  }
  // Ao adiar, as faturas puladas ficam sem cobrança.
  for (let i = 0; i < edit.invoiceShift; i++) saved[addMonths(key, i)] = null

  const earlier = p.rules.filter((r) => r.from < key && r.from < rule.from)
  let end = p.end
  if (end !== undefined) end = addMonths(end, edit.invoiceShift)
  return { ok: true, value: { ...p, rules: [...earlier, rule], saved, end } }
}

/** Edita desta fatura em diante, sem mexer nas que têm alguém pago. */
export function editPurchase(p: Purchase, key: string, edit: Edit): EditResult {
  if (!detailsAreValid(edit)) return failed('invalid')
  const target = findOccurrence(p, key)
  if (!target) return failed('not-found')
  if (anyPaid(target)) return failed('someone-paid')
  const moved = edit.invoiceShift !== 0 || edit.date !== target.date
  if (moved && laterStored(p, key).some(anyPaid)) return failed('later-paid')

  if (p.kind === 'fixed') return editFixed(p, key, edit)
  return editInstallments(p, key, edit)
}
