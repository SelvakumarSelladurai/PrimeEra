import type { CurrencyCode, Money } from '../../types/product'

const CURRENCY_LOCALE_MAP: Record<CurrencyCode, string> = {
  INR: 'en-IN',
  USD: 'en-US',
}

/**
 * Formats an integer minor-unit amount (e.g. paise for INR, cents for USD)
 * using Intl.NumberFormat. Whole-unit prices omit trailing .00 decimals.
 */
export function formatMinorCurrency(
  amountMinor: number,
  currency: CurrencyCode,
  locale: string = CURRENCY_LOCALE_MAP[currency],
): string {
  const majorAmount = amountMinor / 100
  const hasFraction = amountMinor % 100 !== 0

  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0,
  }).format(majorAmount)
}

export function formatMoney(money: Money): string {
  return formatMinorCurrency(money.amountMinor, money.currency)
}

/**
 * Parses a decimal rupee input (e.g. "199", "199.5", "199.50") into integer paise
 * using string arithmetic to prevent floating-point rounding bugs.
 * Returns null if invalid, zero, negative, or more than 2 decimal places.
 */
export function parseRupeesToPaise(rawInput: string): number | null {
  const cleaned = rawInput.trim().replace(/,/g, '')
  if (!/^\d+(?:\.\d{1,2})?$/.test(cleaned)) {
    return null
  }
  const [wholePart, fracPart = ''] = cleaned.split('.')
  const rupees = Number.parseInt(wholePart, 10)
  const paise = Number.parseInt(fracPart.padEnd(2, '0'), 10)
  const total = rupees * 100 + paise
  if (!Number.isSafeInteger(total) || total <= 0 || total > 100_000_000) {
    return null
  }
  return total
}

export function formatPaiseForInput(amountMinor: number): string {
  const whole = Math.floor(amountMinor / 100)
  const rem = amountMinor % 100
  if (rem === 0) return String(whole)
  return `${whole}.${String(rem).padStart(2, '0')}`
}
