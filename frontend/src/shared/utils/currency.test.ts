import { describe, expect, it } from 'vitest'
import { formatMinorCurrency, formatMoney } from './currency'

describe('currency formatting', () => {
  it('formats whole INR minor units without decimals', () => {
    expect(formatMinorCurrency(19900, 'INR')).toBe('₹199')
  })

  it('formats larger INR minor units with Indian grouping', () => {
    expect(formatMinorCurrency(14990000, 'INR')).toBe('₹1,49,900')
  })

  it('formats fractional minor units with two decimals', () => {
    expect(formatMinorCurrency(19950, 'INR')).toBe('₹199.50')
  })

  it('formats Money objects consistently', () => {
    expect(formatMoney({ amountMinor: 19900, currency: 'INR' })).toBe('₹199')
    expect(formatMoney({ amountMinor: 1200, currency: 'USD' })).toBe('$12')
  })
})
