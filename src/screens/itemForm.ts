import type { AppData } from '../data/appData.ts'
import { freeColor } from '../domain/colors.ts'
import { closingDate, dueDate, type Bank, type Cycle } from '../domain/cycle.ts'
import { addMonths, monthLabel, monthOf, type IsoDate, type Month } from '../domain/dates.ts'
import { removalError, validateItem, type ItemError, type Person, type RemoveError } from '../domain/settings.ts'

export type Kind = 'person' | 'bank'

/** O que está digitado no cadastro de uma pessoa ou de um banco. */
export interface ItemForm {
  kind: Kind
  id: string
  isNew: boolean
  name: string
  color: string
  closingDay: string
  dueDay: string
  shiftClosing: boolean
  overrides: NonNullable<Bank['overrides']>
}

function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
}

function listOf(data: AppData, kind: Kind): (Person | Bank)[] {
  if (kind === 'person') return data.people
  return data.banks
}

export function openForm(data: AppData, kind: Kind, id?: string): ItemForm {
  const item = listOf(data, kind).find((x) => x.id === id)
  const usedColors = [...data.people, ...data.banks].map((x) => x.color)
  const form: ItemForm = {
    kind,
    id: item?.id ?? newId(),
    isNew: !item,
    name: item?.name ?? '',
    color: item?.color ?? freeColor(usedColors),
    closingDay: '',
    dueDay: '',
    shiftClosing: false,
    overrides: {},
  }
  const bank = data.banks.find((x) => x.id === id)
  if (bank?.cycle) {
    form.closingDay = String(bank.cycle.closingDay)
    form.dueDay = String(bank.cycle.dueDay)
    form.shiftClosing = bank.cycle.shiftClosing
  }
  if (bank?.overrides) form.overrides = bank.overrides
  return form
}

function parseDay(text: string) {
  if (!/^\d{1,2}$/.test(text.trim())) return null
  const day = Number(text)
  if (day < 1 || day > 31) return null
  return day
}

/** O ciclo digitado, quando os dois dias são válidos. */
export function cycleOf(form: ItemForm): Cycle | null {
  const closingDay = parseDay(form.closingDay)
  const dueDay = parseDay(form.dueDay)
  if (closingDay === null || dueDay === null) return null
  // O vencimento em fim de semana sempre passa para a segunda.
  return { closingDay, dueDay, shiftClosing: form.shiftClosing, shiftDue: true }
}

function toPerson(form: ItemForm): Person {
  return { id: form.id, name: form.name.trim(), color: form.color.toUpperCase() }
}

function toBank(form: ItemForm): Bank {
  const bank: Bank = toPerson(form)
  const cycle = cycleOf(form)
  if (!cycle) return bank
  bank.cycle = cycle
  if (Object.keys(form.overrides).length > 0) bank.overrides = form.overrides
  return bank
}

/** Datas de uma fatura no banco digitado: as que valem e as que o ciclo daria sozinho. */
export function monthDates(form: ItemForm, month: Month) {
  const cycle = cycleOf(form)
  if (!cycle) return null
  const plain: Bank = { id: form.id, name: '', color: '', cycle }
  const bank: Bank = { ...plain, overrides: form.overrides }
  return {
    closing: closingDate(bank, month)!,
    due: dueDate(bank, month)!,
    defaults: { closing: closingDate(plain, month)!, due: dueDate(plain, month)! },
    corrected: month in form.overrides,
  }
}

/** Corrige uma data de um mês; voltar ao valor do ciclo desfaz a correção. */
export function correct(form: ItemForm, month: Month, field: 'closing' | 'due', date: IsoDate): ItemForm {
  const dates = monthDates(form, month)
  if (!dates) return form
  const entry = { ...form.overrides[month], [field]: date }
  if (date === '' || date === dates.defaults[field]) delete entry[field]
  if (!entry.closing && !entry.due) return clearCorrection(form, month)
  return { ...form, overrides: { ...form.overrides, [month]: entry } }
}

export function clearCorrection(form: ItemForm, month: Month): ItemForm {
  const overrides = { ...form.overrides }
  delete overrides[month]
  return { ...form, overrides }
}

/** O fechamento fica no mês da fatura ou no seguinte, e o vencimento vem depois dele. */
function isBadCorrection(form: ItemForm, month: Month) {
  const { closing, due } = monthDates(form, month)!
  const closingMonth = monthOf(closing)
  if (closingMonth !== month && closingMonth !== addMonths(month, 1)) return true
  if (due <= closing) return true
  return monthOf(due) > addMonths(month, 2)
}

const MESSAGES: Record<ItemError, string> = {
  'no-name': 'Digite um nome.',
  'duplicate-name': 'Esse nome já existe.',
  'bad-day': 'Dia deve ser de 1 a 31.',
  'dark-color': 'Cor escura demais, não dá pra ler no fundo.',
  'duplicate-color': 'Essa cor já está em uso.',
}

const REMOVE_MESSAGES: Record<RemoveError, string> = {
  'in-use': 'Há compras usando esse nome, não dá pra remover.',
  'last-one': 'Precisa sobrar pelo menos um.',
}

export type SaveResult = { ok: true; data: AppData } | { ok: false; message: string }

function failed(message: string): SaveResult {
  return { ok: false, message }
}

function checkDays(form: ItemForm) {
  const filled = [form.closingDay, form.dueDay].filter((day) => day.trim() !== '').length
  if (filled === 1) return 'Preencha o fechamento e o vencimento, ou deixe os dois vazios.'
  if (filled === 2 && !cycleOf(form)) return MESSAGES['bad-day']
  return null
}

/** Troca o item de mesmo id ou acrescenta no fim. */
function upsert<T extends { id: string }>(list: T[], item: T): T[] {
  if (!list.some((x) => x.id === item.id)) return [...list, item]
  return list.map((x) => (x.id === item.id ? item : x))
}

function savePerson(data: AppData, form: ItemForm): SaveResult {
  const person = toPerson(form)
  const error = validateItem(person, data.people, [...data.people, ...data.banks])
  if (error) return failed(MESSAGES[error])
  return { ok: true, data: { ...data, people: upsert(data.people, person) } }
}

function saveBank(data: AppData, form: ItemForm): SaveResult {
  const daysProblem = checkDays(form)
  if (daysProblem) return failed(daysProblem)
  const bank = toBank(form)
  const error = validateItem(bank, data.banks, [...data.people, ...data.banks])
  if (error) return failed(MESSAGES[error])
  if (bank.cycle) {
    const month = Object.keys(form.overrides).sort().find((m) => isBadCorrection(form, m))
    if (month) {
      return failed(`Confira as datas corrigidas de ${monthLabel(month)}: o vencimento vem depois do fechamento.`)
    }
  }
  return { ok: true, data: { ...data, banks: upsert(data.banks, bank) } }
}

export function saveForm(data: AppData, form: ItemForm): SaveResult {
  if (form.kind === 'person') return savePerson(data, form)
  return saveBank(data, form)
}

export function removeItem(data: AppData, form: ItemForm): SaveResult {
  const error = removalError(form.kind, form.id, listOf(data, form.kind).length, data.purchases)
  if (error) return failed(REMOVE_MESSAGES[error])
  if (form.kind === 'person') {
    return { ok: true, data: { ...data, people: data.people.filter((p) => p.id !== form.id) } }
  }
  return { ok: true, data: { ...data, banks: data.banks.filter((b) => b.id !== form.id) } }
}
