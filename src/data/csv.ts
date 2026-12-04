import { currentInvoice } from '../domain/cycle.ts'
import { addMonths, monthLabel, type IsoDate, type Month } from '../domain/dates.ts'
import { entriesIn, type Entry } from '../domain/invoice.ts'
import { firstInvoice, isPaid, paidCents, remaining, type Purchase } from '../domain/purchase.ts'
import type { AppData } from './appData.ts'

const HEADER = 'Fatura;Data;Nome;Pessoa;Banco;Tipo;Valor;Abatido;Falta;Pago'

export function csvFileName(today: IsoDate) {
  return `quitai-gastos-${today}.csv`
}

/** Fixos não têm fim: entram até a fatura atual, ou até a última que foi gravada. */
function lastInvoice(p: Purchase, current: Month): Month {
  if (p.kind !== 'fixed') return p.occurrences.map((o) => o.invoice).sort().reverse()[0]
  return [current, ...Object.keys(p.saved)].sort().reverse()[0]
}

function allEntries(data: AppData, today: IsoDate) {
  const current = currentInvoice(data.banks, today)
  const entries: Entry[] = []
  for (const purchase of data.purchases) {
    const last = lastInvoice(purchase, current)
    for (let month = firstInvoice(purchase); month <= last; month = addMonths(month, 1)) {
      entries.push(...entriesIn([purchase], month))
    }
  }
  return entries.sort((a, b) => a.invoice.localeCompare(b.invoice) || a.date.localeCompare(b.date))
}

function textCell(text: string) {
  // O apóstrofo impede a planilha de tratar o texto como fórmula.
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
  return `"${safe.replaceAll('"', '""')}"`
}

function moneyCell(cents: number) {
  return (cents / 100).toFixed(2).replace('.', ',')
}

function dateCell(date: IsoDate) {
  const [year, month, day] = date.split('-')
  return `${day}/${month}/${year}`
}

function typeCell(entry: Entry) {
  if (entry.tag === '') return 'Único'
  if (entry.tag === 'Fixo') return 'Fixo'
  return `Parcela ${entry.tag}`
}

function line(data: AppData, entry: Entry) {
  const person = data.people.find((p) => p.id === entry.personId)?.name ?? '?'
  const bank = data.banks.find((b) => b.id === entry.bankId)?.name ?? '?'
  return [
    monthLabel(entry.invoice),
    dateCell(entry.date),
    textCell(entry.name),
    textCell(person),
    textCell(bank),
    typeCell(entry),
    moneyCell(entry.share.cents),
    moneyCell(paidCents(entry.share)),
    moneyCell(remaining(entry.share)),
    isPaid(entry.share) ? 'sim' : 'não',
  ].join(';')
}

/** Uma linha por conta, no formato que a planilha em português abre direto. */
export function csvText(data: AppData, today: IsoDate) {
  const lines = allEntries(data, today).map((entry) => line(data, entry))
  // O primeiro caractere (BOM) avisa a planilha de que o arquivo é UTF-8.
  return `﻿${[HEADER, ...lines].join('\r\n')}\r\n`
}
