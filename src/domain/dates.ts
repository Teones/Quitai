/** Data no formato "AAAA-MM-DD". */
export type IsoDate = string
/** Mês no formato "AAAA-MM". Identifica uma fatura. */
export type Month = string

function pad(n: number) {
  return String(n).padStart(2, '0')
}

export function monthOf(date: IsoDate): Month {
  return date.slice(0, 7)
}

export function dayOf(date: IsoDate): number {
  return Number(date.slice(8))
}

function monthIndex(month: Month) {
  const year = Number(month.slice(0, 4))
  const number = Number(month.slice(5, 7))
  return year * 12 + number - 1
}

export function addMonths(month: Month, n: number): Month {
  const index = monthIndex(month) + n
  const year = Math.floor(index / 12)
  const number = (index % 12) + 1
  return `${year}-${pad(number)}`
}

export function monthsBetween(from: Month, to: Month): number {
  return monthIndex(to) - monthIndex(from)
}

/** Se o dia não existe no mês, usa o último. */
export function dateInMonth(month: Month, day: number): IsoDate {
  const [year, number] = month.split('-').map(Number)
  const lastDay = new Date(Date.UTC(year, number, 0)).getUTCDate()
  return `${month}-${pad(Math.min(day, lastDay))}`
}

export function shiftDate(date: IsoDate, months: number): IsoDate {
  return dateInMonth(addMonths(monthOf(date), months), dayOf(date))
}

/** Sábado e domingo passam para a segunda. Feriados não são considerados. */
export function nextWeekday(date: IsoDate): IsoDate {
  const d = new Date(date + 'T00:00:00Z')
  const saturday = 6
  const sunday = 0
  if (d.getUTCDay() === saturday) d.setUTCDate(d.getUTCDate() + 2)
  if (d.getUTCDay() === sunday) d.setUTCDate(d.getUTCDate() + 1)
  return d.toISOString().slice(0, 10)
}

/** Usa o fuso do aparelho. */
export function toIsoDate(d: Date): IsoDate {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

const NAMES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']

export function monthLabel(month: Month): string {
  const number = Number(month.slice(5, 7))
  return `${NAMES[number - 1]}/${month.slice(0, 4)}`
}

export function dayLabel(date: IsoDate): string {
  return `${date.slice(8)}/${date.slice(5, 7)}`
}
