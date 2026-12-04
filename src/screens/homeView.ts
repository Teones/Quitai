import type { AppData } from '../data/appData.ts'
import { currentInvoice } from '../domain/cycle.ts'
import { dayLabel, type IsoDate, type Month } from '../domain/dates.ts'
import { entriesIn, entriesTotal, entryValue, filterEntries, overdueEntries, type Entry } from '../domain/invoice.ts'
import { formatCents } from '../domain/money.ts'
import { isPaid, paidCents } from '../domain/purchase.ts'

export interface HomeFilters {
  /** null acompanha a fatura atual. */
  month: Month | null
  paid: boolean
  query: string
  personId: string
  bankId: string
}

export const noFilters: HomeFilters = { month: null, paid: false, query: '', personId: '', bankId: '' }

function accountId(e: Entry) {
  return `${e.purchaseId}/${e.key}/${e.personId}`
}

/** A linha de detalhes de uma conta: data, banco, parcela e abatimento. */
function describe(data: AppData, entry: Entry) {
  const bank = data.banks.find((b) => b.id === entry.bankId)
  const parts = [dayLabel(entry.date), bank?.name ?? '?']
  if (entry.tag) parts.push(entry.tag)
  if (entry.shared) parts.push('dividida')
  const paid = paidCents(entry.share)
  if (!isPaid(entry.share) && paid > 0) {
    parts.push(`abatido ${formatCents(paid)} de ${formatCents(entry.share.cents)}`)
  }
  return parts.join(' · ')
}

function toRow(data: AppData, entry: Entry, late: boolean) {
  const person = data.people.find((p) => p.id === entry.personId)
  return {
    id: accountId(entry),
    account: { purchaseId: entry.purchaseId, key: entry.key, personId: entry.personId },
    name: entry.name,
    person: person?.name ?? '?',
    color: person?.color ?? '#A3A9B8',
    value: entryValue(entry),
    paid: isPaid(entry.share),
    details: describe(data, entry),
    late,
  }
}

/** O aviso de atraso aparece só na fatura atual e leva à mais antiga. */
function lateWarning(late: Entry[], onCurrent: boolean) {
  if (!onCurrent || late.length === 0) return null
  const oldest = late.map((e) => e.invoice).sort()[0]
  return { total: entriesTotal(late), month: oldest }
}

export type Row = ReturnType<typeof toRow>

export function homeView(data: AppData, filters: HomeFilters, today: IsoDate) {
  const current = currentInvoice(data.banks, today)
  const month = filters.month ?? current
  const all = entriesIn(data.purchases, month)
  const open = all.filter((e) => !isPaid(e.share))
  const shown = filterEntries(all, filters)
  const late = overdueEntries(data.purchases, data.banks, today)
  const lateIds = new Set(late.map(accountId))

  return {
    month,
    isCurrent: month === current,
    due: entriesTotal(open),
    openCount: open.length,
    paidCount: all.length - open.length,
    late: lateWarning(late, month === current),
    filtering: Boolean(filters.query.trim() || filters.personId || filters.bankId),
    filteredTotal: entriesTotal(shown),
    rows: shown.map((e) => toRow(data, e, lateIds.has(accountId(e)))),
  }
}
