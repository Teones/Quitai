import { describe, expect, it } from 'vitest'
import { formatCents, parseCents } from './money.ts'

describe('parseCents', () => {
  it.each([
    ['1.234,56', 123456],
    ['1234,56', 123456],
    ['12.50', 1250],
    ['1.234', 123400],
    ['R$ 10', 1000],
    ['0,5', 50],
    ['19,99', 1999],
  ])('lê %s', (text, cents) => expect(parseCents(text)).toBe(cents))

  it.each(['-1', 'abc', '', '1,234.56', '1,234', '12,5,0', '10 reais'])('recusa "%s"', (text) =>
    expect(parseCents(text)).toBeNull(),
  )

  it('formata com vírgula', () => expect(formatCents(123456)).toBe('R$ 1234,56'))
})
