import type { Bank } from '../domain/cycle.ts'
import type { Cents } from '../domain/money.ts'
import type { Purchase } from '../domain/purchase.ts'
import type { Person } from '../domain/settings.ts'
import { DEFAULT_TOLERANCE } from '../domain/suggest.ts'

export const DATA_VERSION = 1

/** Tudo o que o app guarda. */
export interface AppData {
  version: typeof DATA_VERSION
  people: Person[]
  banks: Bank[]
  purchases: Purchase[]
  tolerance: Cents
}

export const initialData = (): AppData => ({
  version: DATA_VERSION,
  people: [{ id: 'eu', name: 'Eu', color: '#FFE600' }],
  banks: [],
  purchases: [],
  tolerance: DEFAULT_TOLERANCE,
})
