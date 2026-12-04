/** Data no formato "AAAA-MM-DD". */
export type IsoDate = string
/** Mês no formato "AAAA-MM". Identifica uma fatura. */
export type Month = string

const pad = (n: number) => String(n).padStart(2, '0')

export const monthOf = (date: IsoDate): Month => date.slice(0, 7)
export const dayOf = (date: IsoDate): number => Number(date.slice(8))

const monthIndex = (month: Month) => Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1

export function addMonths(month: Month, n: number): Month {
  const i = monthIndex(month) + n
  return `${Math.floor(i / 12)}-${pad((i % 12) + 1)}`
}

/** Quantos meses de `from` até `to`. */
export const monthsBetween = (from: Month, to: Month): number => monthIndex(to) - monthIndex(from)

/** Dia dentro do mês; se o dia não existe nele, usa o último. */
export function dateInMonth(month: Month, day: number): IsoDate {
  const [year, m] = month.split('-').map(Number)
  const last = new Date(Date.UTC(year, m, 0)).getUTCDate()
  return `${month}-${pad(Math.min(day, last))}`
}

export const shiftDate = (date: IsoDate, months: number): IsoDate =>
  dateInMonth(addMonths(monthOf(date), months), dayOf(date))

/** Sábado e domingo passam para a segunda. Feriados não são considerados. */
export function nextWeekday(date: IsoDate): IsoDate {
  const d = new Date(date + 'T00:00:00Z')
  const add = d.getUTCDay() === 6 ? 2 : d.getUTCDay() === 0 ? 1 : 0
  d.setUTCDate(d.getUTCDate() + add)
  return d.toISOString().slice(0, 10)
}

/** Data de hoje no fuso do aparelho. */
export const toIsoDate = (d: Date): IsoDate => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

const NAMES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']

export const monthLabel = (month: Month): string => `${NAMES[Number(month.slice(5, 7)) - 1]}/${month.slice(0, 4)}`

export const dayLabel = (date: IsoDate): string => `${date.slice(8)}/${date.slice(5, 7)}`
