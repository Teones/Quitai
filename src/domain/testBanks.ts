// Bancos fictícios usados nos testes.
import type { Bank } from './cycle.ts'

// Em 2026: 14 e 21/11 são sábados; 18/10 é domingo; 5/12 é sábado.
export const aurora: Bank = {
  id: 'aurora',
  name: 'Banco Aurora',
  color: '#B15CFF',
  cycle: { closingDay: 14, dueDay: 21, shiftClosing: false, shiftDue: true },
}

export const boreal: Bank = {
  id: 'boreal',
  name: 'Banco Boreal',
  color: '#FF9F1C',
  cycle: { closingDay: 18, dueDay: 5, shiftClosing: true, shiftDue: true },
}

export const semCiclo: Bank = { id: 'sem-ciclo', name: 'Banco Cometa', color: '#FFFFFF' }
