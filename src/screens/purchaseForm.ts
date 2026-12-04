import type { AppData } from '../data/appData.ts'
import { invoiceFor, type Bank } from '../domain/cycle.ts'
import { addMonths, monthOf, monthsBetween, type IsoDate, type Month } from '../domain/dates.ts'
import { formatCents, parseCents, type Cents } from '../domain/money.ts'
import {
  createPurchase,
  editPurchase,
  findOccurrence,
  MAX_INSTALLMENTS,
  totalOf,
  type EditError,
  type Purchase,
} from '../domain/purchase.ts'
import { splitDifference, splitEqually, splitIsValid, type ShareInput } from '../domain/split.ts'

/** O que está digitado no formulário de gasto. */
export interface PurchaseForm {
  value: string
  name: string
  date: IsoDate
  /** Quantos meses a primeira fatura fica depois do mês da data. */
  offset: number
  /** Verdadeiro quando "Próxima fatura" não deve mais mudar sozinha. */
  offsetLocked: boolean
  people: string[]
  mode: 'equal' | 'custom'
  /** Valor digitado por pessoa, na divisão por valor. */
  values: Record<string, string>
  bankId: string
  kind: Purchase['kind']
  count: string
  /** Na edição de uma parcela, quantas faturas ela está depois da primeira. */
  installmentIndex: number
}

function toText(cents: Cents) {
  return (cents / 100).toFixed(2).replace('.', ',')
}

export function newForm(today: IsoDate): PurchaseForm {
  return {
    value: '',
    name: '',
    date: today,
    offset: 0,
    offsetLocked: false,
    people: [],
    mode: 'equal',
    values: {},
    bankId: '',
    kind: 'single',
    count: '',
    installmentIndex: 0,
  }
}

export function editForm(purchase: Purchase, key: string): PurchaseForm | null {
  const occurrence = findOccurrence(purchase, key)
  if (!occurrence) return null
  let installmentIndex = 0
  if (purchase.kind === 'installment') installmentIndex = Number(key) - 1

  const total = totalOf(occurrence.shares)
  const people = occurrence.shares.map((s) => s.personId)
  const equal = splitEqually(total, people)
  const isEqual = occurrence.shares.every((s, i) => s.cents === equal[i].cents)
  const values: Record<string, string> = {}
  for (const share of occurrence.shares) values[share.personId] = toText(share.cents)

  return {
    value: toText(total),
    name: occurrence.name,
    date: occurrence.date,
    offset: monthsBetween(monthOf(occurrence.date), occurrence.invoice) - installmentIndex,
    offsetLocked: true,
    people,
    mode: isEqual ? 'equal' : 'custom',
    values,
    bankId: occurrence.bankId,
    kind: purchase.kind,
    count: '',
    installmentIndex,
  }
}

function hasValidDate(form: PurchaseForm) {
  return /^\d{4}-\d{2}-\d{2}$/.test(form.date) && form.date >= '2000-01-01'
}

function automaticOffset(banks: Bank[], form: PurchaseForm) {
  const bank = banks.find((b) => b.id === form.bankId)
  if (!bank || !hasValidDate(form)) return 0
  return monthsBetween(monthOf(form.date), invoiceFor(bank, form.date))
}

/** Aplica uma mudança de data ou banco, remarcando "Próxima fatura" se ainda for automática. */
export function changeDateOrBank(banks: Bank[], form: PurchaseForm, change: { date?: IsoDate; bankId?: string }) {
  const next = { ...form, ...change }
  if (next.offsetLocked) return next
  return { ...next, offset: automaticOffset(banks, next) }
}

export function toggleNextInvoice(form: PurchaseForm): PurchaseForm {
  const offset = form.offset >= 1 ? 0 : 1
  return { ...form, offset, offsetLocked: true }
}

export function togglePerson(form: PurchaseForm, personId: string): PurchaseForm {
  if (form.people.includes(personId)) return { ...form, people: form.people.filter((id) => id !== personId) }
  return { ...form, people: [...form.people, personId] }
}

function isSplitByValue(form: PurchaseForm) {
  return form.people.length > 1 && form.mode === 'custom'
}

export function sharesOf(form: PurchaseForm): ShareInput[] {
  if (isSplitByValue(form)) {
    return form.people.map((personId) => ({ personId, cents: parseCents(form.values[personId] ?? '') ?? 0 }))
  }
  if (form.people.length === 0) return []
  return splitEqually(parseCents(form.value) ?? 0, form.people)
}

export function splitMessage(form: PurchaseForm) {
  const total = parseCents(form.value) ?? 0
  const shares = sharesOf(form)
  const difference = splitDifference(total, shares)
  if (difference > 0) return { ok: false, text: `Faltam ${formatCents(difference)}` }
  if (difference < 0) return { ok: false, text: `Passou ${formatCents(-difference)}` }
  if (!splitIsValid(total, shares)) return { ok: false, text: 'Cada pessoa precisa ter um valor.' }
  return { ok: true, text: 'Soma confere.' }
}

/** Fatura em que esta cobrança entra, quando a data é válida. */
export function targetInvoice(form: PurchaseForm): Month | null {
  if (!hasValidDate(form)) return null
  return addMonths(monthOf(form.date), form.offset + form.installmentIndex)
}

function isValidCount(text: string) {
  const count = Number(text)
  return Number.isInteger(count) && count >= 2 && count <= MAX_INSTALLMENTS
}

export function missingFields(form: PurchaseForm, editing: boolean): string[] {
  const total = parseCents(form.value) ?? 0
  const missing: string[] = []
  if (total === 0) missing.push('valor válido')
  if (!form.name.trim()) missing.push('nome')
  if (!hasValidDate(form)) missing.push('data')
  if (form.people.length === 0) missing.push('pessoa')
  else if (total > 0 && !splitIsValid(total, sharesOf(form))) missing.push('divisão que feche')
  if (!form.bankId) missing.push('banco')
  if (!editing && form.kind === 'installment' && !isValidCount(form.count)) missing.push('parcelas (2 a 48)')
  return missing
}

function detailsOf(form: PurchaseForm) {
  return { date: form.date, name: form.name.trim(), bankId: form.bankId, shares: sharesOf(form) }
}

export type SaveResult = { ok: true; data: AppData; invoice: Month } | { ok: false; message: string }

export function saveNewPurchase(data: AppData, form: PurchaseForm): SaveResult {
  if (missingFields(form, false).length > 0) return { ok: false, message: 'Preencha o que falta.' }
  const invoice = targetInvoice(form)!
  const purchase = createPurchase({
    ...detailsOf(form),
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
    invoice,
    kind: form.kind,
    count: Number(form.count),
  })
  return { ok: true, data: { ...data, purchases: [...data.purchases, purchase] }, invoice }
}

const EDIT_MESSAGES: Record<EditError, string> = {
  invalid: 'Confira os campos.',
  'not-found': 'Essa compra não existe mais.',
  'someone-paid': 'Alguém desta compra já pagou. Cancele o pagamento antes de editar.',
  'later-paid': 'Há uma cobrança seguinte já paga. Para mudar a data ou a fatura, cancele o pagamento dela antes.',
  'payments-conflict': 'Há abatimento maior que o novo valor, ou de pessoa retirada. Remova o abatimento antes.',
  'overlaps-earlier': 'A fatura anterior já tem a cobrança deste fixo.',
}

export function saveEditedPurchase(data: AppData, purchaseId: string, key: string, form: PurchaseForm): SaveResult {
  if (missingFields(form, true).length > 0) return { ok: false, message: 'Preencha o que falta.' }
  const purchase = data.purchases.find((p) => p.id === purchaseId)
  const original = purchase ? editForm(purchase, key) : null
  if (!purchase || !original) return { ok: false, message: EDIT_MESSAGES['not-found'] }

  const before = targetInvoice(original)!
  const after = targetInvoice(form)!
  const result = editPurchase(purchase, key, { ...detailsOf(form), invoiceShift: monthsBetween(before, after) })
  if (!result.ok) return { ok: false, message: EDIT_MESSAGES[result.error] }

  const purchases = data.purchases.map((p) => (p.id === purchaseId ? result.value : p))
  return { ok: true, data: { ...data, purchases }, invoice: after }
}
