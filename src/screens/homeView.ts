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

const accountId = (e: Entry) => `${e.purchaseId}/${e.key}/${e.personId}`

export function homeView(data: AppData, filters: HomeFilters, today: IsoDate) {
  const current = currentInvoice(data.banks, today)
  const month = filters.month ?? current
  const all = entriesIn(data.purchases, month)
  const shown = filterEntries(all, filters)
  const late = overdueEntries(data.purchases, data.banks, today)
  const lateIds = new Set(late.map(accountId))
  const filtering = !!(filters.query.trim() || filters.personId || filters.bankId)

  return {
    month,
    isCurrent: month === current,
    due: entriesTotal(all.filter((e) => !isPaid(e.share))),
    openCount: all.filter((e) => !isPaid(e.share)).length,
    paidCount: all.filter((e) => isPaid(e.share)).length,
    // O aviso de atraso aparece só na fatura atual e leva à mais antiga.
    late:
      month === current && late.length
        ? { total: entriesTotal(late), month: late.map((e) => e.invoice).reduce((a, b) => (a < b ? a : b)) }
        : null,
    filtering,
    filteredTotal: entriesTotal(shown),
    rows: shown.map((e) => {
      const person = data.people.find((p) => p.id === e.personId)
      return {
        id: accountId(e),
        name: e.name,
        person: person?.name ?? '?',
        color: person?.color ?? '#A3A9B8',
        value: entryValue(e),
        late: lateIds.has(accountId(e)),
        details: [
          dayLabel(e.date),
          data.banks.find((b) => b.id === e.bankId)?.name ?? '?',
          e.tag,
          e.shared ? 'dividida' : '',
          !isPaid(e.share) && paidCents(e.share) > 0
            ? `abatido ${formatCents(paidCents(e.share))} de ${formatCents(e.share.cents)}`
            : '',
        ]
          .filter(Boolean)
          .join(' · '),
      }
    }),
  }
}
