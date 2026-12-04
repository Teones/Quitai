import type { Bank } from '../domain/cycle.ts'
import { detailsAreValid, MAX_INSTALLMENTS, totalOf, type Occurrence, type Share } from '../domain/purchase.ts'
import type { Person } from '../domain/settings.ts'
import { DATA_VERSION, type AppData } from './appData.ts'

// Um arquivo alterado à mão ou incompleto não pode entrar: o app quebraria ao abrir.

type Fields = Record<string, unknown>

function isObject(value: unknown): value is Fields {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isText(value: unknown): value is string {
  return typeof value === 'string' && value !== ''
}

function isCents(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0
}

function isMonth(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value)
}

function isDate(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(value)
}

function isDay(value: unknown) {
  return Number.isInteger(value) && (value as number) >= 1 && (value as number) <= 31
}

function isList<T>(value: unknown, isItem: (item: unknown) => item is T): value is T[] {
  return Array.isArray(value) && value.every(isItem)
}

function hasUniqueIds(items: { id: string }[]) {
  return new Set(items.map((i) => i.id)).size === items.length
}

function isPerson(value: unknown): value is Person {
  if (!isObject(value)) return false
  if (!isText(value.id) || !isText(value.name)) return false
  return typeof value.color === 'string' && /^#[0-9a-f]{6}$/i.test(value.color)
}

function isCycle(value: unknown) {
  if (!isObject(value)) return false
  if (!isDay(value.closingDay) || !isDay(value.dueDay)) return false
  return typeof value.shiftClosing === 'boolean' && typeof value.shiftDue === 'boolean'
}

function isOverrides(value: unknown) {
  if (!isObject(value)) return false
  return Object.entries(value).every(([month, dates]) => {
    if (!isMonth(month) || !isObject(dates)) return false
    return Object.values(dates).every((date) => date === undefined || isDate(date))
  })
}

function isBank(value: unknown): value is Bank {
  if (!isPerson(value)) return false
  const bank = value as unknown as Fields
  if (bank.cycle !== undefined && !isCycle(bank.cycle)) return false
  return bank.overrides === undefined || isOverrides(bank.overrides)
}

interface Known {
  people: Set<string>
  banks: Set<string>
}

/** Data, nome, banco e divisão, comuns a faturas e regras de fixos. */
function areDetails(value: Fields, known: Known) {
  const { date, name, bankId, shares } = value
  if (!isDate(date) || typeof name !== 'string') return false
  if (typeof bankId !== 'string' || !known.banks.has(bankId)) return false
  if (!Array.isArray(shares)) return false
  const sharesOk = shares.every((s) => isObject(s) && typeof s.personId === 'string' && known.people.has(s.personId) && isCents(s.cents))
  if (!sharesOk) return false
  return detailsAreValid({ date, name, bankId, shares })
}

function arePayments(share: Share) {
  if (!Array.isArray(share.payments)) return false
  let total = 0
  for (const payment of share.payments as unknown[]) {
    if (!isObject(payment) || !isCents(payment.cents) || !isDate(payment.date)) return false
    if (typeof payment.settled !== 'boolean') return false
    total += payment.cents
  }
  return total <= share.cents
}

function isOccurrence(value: unknown, known: Known): value is Occurrence {
  if (!isObject(value)) return false
  if (!isText(value.key) || !isMonth(value.invoice) || !areDetails(value, known)) return false
  const shares = value.shares as Share[]
  return totalOf(shares) > 0 && shares.every(arePayments)
}

function areInstallments(value: unknown, known: Known) {
  if (!Array.isArray(value) || value.length === 0) return false
  if (!value.every((o) => isOccurrence(o, known) && /^[1-9]\d*$/.test(o.key))) return false
  return new Set(value.map((o) => o.key)).size === value.length
}

function areRules(value: unknown, known: Known) {
  if (!Array.isArray(value) || value.length === 0) return false
  return value.every((r) => isObject(r) && isMonth(r.from) && isMonth(r.anchor) && areDetails(r, known))
}

function areSaved(value: unknown, known: Known) {
  if (!isObject(value)) return false
  return Object.entries(value).every(([month, o]) => {
    if (!isMonth(month)) return false
    if (o === null) return true
    return isOccurrence(o, known) && o.key === month && o.invoice === month
  })
}

function isPurchase(value: unknown, known: Known) {
  if (!isObject(value) || !isText(value.id)) return false
  if (value.kind === 'single') return areInstallments(value.occurrences, known)
  if (value.kind === 'installment') {
    const count = value.count as number
    if (!Number.isInteger(count) || count < 2 || count > MAX_INSTALLMENTS) return false
    return areInstallments(value.occurrences, known)
  }
  if (value.kind === 'fixed') {
    if (value.end !== undefined && !isMonth(value.end)) return false
    return areRules(value.rules, known) && areSaved(value.saved, known)
  }
  return false
}

export function isAppData(value: unknown): value is AppData {
  if (!isObject(value) || value.version !== DATA_VERSION || !isCents(value.tolerance)) return false
  const { people, banks, purchases } = value
  if (!isList(people, isPerson) || people.length === 0 || !isList(banks, isBank)) return false
  if (!hasUniqueIds(people) || !hasUniqueIds(banks)) return false

  const known = { people: new Set(people.map((p) => p.id)), banks: new Set(banks.map((b) => b.id)) }
  if (!Array.isArray(purchases) || !purchases.every((p) => isPurchase(p, known))) return false
  return hasUniqueIds(purchases)
}
