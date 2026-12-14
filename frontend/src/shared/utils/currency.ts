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
